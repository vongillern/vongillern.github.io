// The Truss case study (truss.html).
// The page works without this script: the film has its own controls, and the charts are HTML and CSS.
// The script marks the chapter that is on the screen, and it connects the marks beside the film to the film.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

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
  // Mark the chapter that the film shows now.
  v.addEventListener('timeupdate', () => {
    let k = -1;
    marks.forEach((t, i) => { if (v.currentTime >= t - 0.05) k = i; });
    items.forEach((li, i) => li.classList.toggle('on', i === k && v.currentTime > 0));
  });
}

initNav();
initFilm();
window.__ready = true;
