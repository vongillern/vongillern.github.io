// The von Gillern case study (von-gillern.html).
// The page works without this script: the clips have their own controls, each pair of pictures shows
// one half of each, and the charts are complete SVG drawings.
// The script marks the chapter on the screen, connects the marks beside the film to the film, moves the
// line between two pictures, steps through the clips, and reads the values of the charts.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const FPS = 24;
const still = matchMedia('(prefers-reduced-motion: reduce)');

function initNav() {
  const links = $$('.pt-nav a');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
}

function initFilm() {
  const box = $('#footage');
  if (!box) return;
  const v = $('video', box);
  const items = $$('.pt-footage-marks li', box);
  const marks = items.map((li) => +$('button', li).dataset.t);
  items.forEach((li, i) => $('button', li).addEventListener('click', () => {
    v.currentTime = marks[i];
    v.play().catch(() => {});
  }));
  v.addEventListener('timeupdate', () => {
    let k = -1;
    marks.forEach((t, i) => { if (v.currentTime >= t - 0.05) k = i; });
    items.forEach((li, i) => li.classList.toggle('on', i === k && v.currentTime > 0));
  });
}

function initWipes() {
  $$('.vg-wipe-view').forEach((w) => {
    const r = $('input', w);
    const set = () => w.style.setProperty('--x', `${r.value}%`);
    r.addEventListener('input', set);
    set();
  });
}

// One video has the draft on its left half and the final on its right half. Each half goes to its own
// canvas, so the two pictures always show the same frame, and they can stand one above the other on a phone.
function initCompare(fig) {
  const v = $('video', fig);
  const view = $('.vg-cmp-view', fig);
  const { a, n, hit } = Object.fromEntries(Object.entries(fig.dataset).map(([k, x]) => [k, +x]));
  const name = $('.pt-stage-bar .label', fig).textContent;
  const count = $('.vg-cmp-f', fig);

  const pair = document.createElement('div');
  pair.className = 'vg-cmp-pair';
  pair.innerHTML = '<div><canvas width="960" height="540"></canvas><span class="label vg-tag a">First draft</span></div>'
    + '<div><canvas width="960" height="540"></canvas><span class="label vg-tag b">Final</span></div>';
  const ctl = document.createElement('div');
  ctl.className = 'vg-cmp-ctl';
  ctl.innerHTML = '<button type="button" class="play">Play</button>'
    + '<button type="button" class="back" aria-label="One frame back">−1</button>'
    + '<button type="button" class="next" aria-label="One frame forward">+1</button>'
    + `<input type="range" min="0" max="${n - 1}" step="1" aria-label="Frame: ${name}">`
    + '<button type="button" class="speed" aria-label="Speed of the clip">½ speed</button>';
  const [c1, c2] = $$('canvas', pair).map((c) => c.getContext('2d'));
  const range = $('input', ctl);
  const play = $('.play', ctl);
  const speed = $('.speed', ctl);

  const paint = (src) => {
    c1.drawImage(src, 0, 0, 960, 540, 0, 0, 960, 540);
    c2.drawImage(src, 960, 0, 960, 540, 0, 0, 960, 540);
  };
  const show = (k) => {
    range.value = k;
    const t = (a + k) / FPS;
    count.innerHTML = `Frame <b>${a + k}</b> · ${t.toFixed(2)} s`;
    range.setAttribute('aria-valuetext', `Frame ${a + k}, ${t.toFixed(2)} seconds`);
  };
  const poster = new Image();
  poster.onload = () => { if (v.readyState < 2) paint(poster); };
  poster.src = v.poster;

  v.controls = false;
  v.removeAttribute('controls');
  v.tabIndex = -1;
  v.setAttribute('aria-hidden', 'true');
  view.append(pair);
  view.after(ctl);
  fig.classList.add('live');
  show(hit - a);

  let started = false;   // The clip starts at the frame of the poster.
  let stopped = still.matches;   // A person stopped the clip, or asked for less motion.
  const now = () => Math.min(n - 1, Math.max(0, Math.floor(v.currentTime * FPS + 0.01)));
  const draw = () => { if (v.readyState >= 2) { paint(v); if (started) show(now()); } };
  const seek = (k) => {
    started = true;
    const go = () => { v.currentTime = (k + 0.5) / FPS; };
    show(k);
    if (v.readyState >= 1) go();
    else { v.preload = 'auto'; v.addEventListener('loadedmetadata', go, { once: true }); v.load(); }
  };
  const run = () => {
    started = true;
    v.playbackRate = speed.dataset.full ? 1 : 0.5;
    v.play().catch(() => {});
  };
  if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
    const tick = () => { draw(); v.requestVideoFrameCallback(tick); };
    v.requestVideoFrameCallback(tick);
  } else {
    const tick = () => { if (!v.paused) { draw(); requestAnimationFrame(tick); } };
    v.addEventListener('play', () => requestAnimationFrame(tick));
  }
  v.addEventListener('seeked', draw);
  v.addEventListener('play', () => { play.textContent = 'Pause'; });
  v.addEventListener('pause', () => { play.textContent = 'Play'; });
  play.addEventListener('click', () => { if (v.paused) { stopped = false; run(); } else { stopped = true; v.pause(); } });
  const step = (d) => { stopped = true; v.pause(); seek(Math.min(n - 1, Math.max(0, +range.value + d))); };
  $('.back', ctl).addEventListener('click', () => step(-1));
  $('.next', ctl).addEventListener('click', () => step(1));
  range.addEventListener('input', () => { stopped = true; v.pause(); seek(+range.value); });
  speed.addEventListener('click', () => {
    if (speed.dataset.full) delete speed.dataset.full; else speed.dataset.full = '1';
    speed.textContent = speed.dataset.full ? 'Full speed' : '½ speed';
    v.playbackRate = speed.dataset.full ? 1 : 0.5;
  });
  // A clip runs only while a person can see it.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !stopped) run();
    else if (!e.isIntersecting) v.pause();
  }, { threshold: 0.55 }).observe(view);
}

// A chart reads its nearest frame to the pointer. The values are also in the table below it.
function initChart(fig) {
  const read = $('.vg-read', fig);
  const first = read.textContent;
  const rows = $$('tbody tr', fig).map((tr) => $$('td', tr).map((td) => td.textContent));
  const heads = $$('thead th', fig).map((th) => th.textContent);
  const svgs = $$('svg', fig);
  const { x0, dx } = svgs[0].dataset;
  const cross = $$('.cross', fig);
  svgs.forEach((svg) => {
    svg.addEventListener('pointermove', (e) => {
      const b = svg.getBoundingClientRect();
      const x = (e.clientX - b.left) * svg.viewBox.baseVal.width / b.width;
      const i = Math.min(rows.length - 1, Math.max(0, Math.round((x - x0) / dx)));
      cross.forEach((l) => { l.classList.add('on'); l.setAttribute('x1', +x0 + i * dx); l.setAttribute('x2', +x0 + i * dx); });
      read.textContent = `Frame ${rows[i][0]} · ${heads[1]} ${rows[i][1]} · ${heads[2]} ${rows[i][2]}`;
    });
    svg.addEventListener('pointerleave', () => { cross.forEach((l) => l.classList.remove('on')); read.textContent = first; });
  });
}

document.body.classList.add('js');
initNav();
initFilm();
initWipes();
$$('.vg-cmp').forEach(initCompare);
$$('.vg-chart').forEach(initChart);
window.__ready = true;
