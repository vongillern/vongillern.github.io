// The Reduction case study (reduction.html).
// The page works without this script: the recipe picker is radio buttons and CSS.
// The script marks the chapter that is on the screen, and it loads the hidden charts early.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function initNav() {
  const links = $$('.pt-nav a');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
}

// A hidden chart is a lazy image, so it loads only when its recipe is chosen.
// Load the other four when the browser is idle, so a change of recipe shows at once.
function initPicker() {
  const load = () => $$('#demo .rx-view img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 4000 });
  else setTimeout(load, 2000);
}

initNav();
initPicker();
window.__ready = true;
