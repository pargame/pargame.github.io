const DESIGN_WIDTH = 1100;
const FIT_BELOW = 900;
const GUTTER = 16;
const SAFETY = 0.97;

function fitDeck() {
  const root = document.documentElement;
  if (window.innerWidth >= FIT_BELOW) {
    root.classList.remove('deck-fit');
    root.style.removeProperty('--deck-zoom');
    return;
  }
  root.classList.add('deck-fit');
  const slide = document.querySelector('.slide.active');
  const container = document.querySelector('.presentation-container');
  if (!slide || !container) return;

  root.classList.add('deck-measuring');
  root.style.setProperty('--deck-zoom', '1');
  const naturalHeight = slide.getBoundingClientRect().height;
  const availWidth = container.clientWidth - GUTTER;
  const availHeight = container.clientHeight - GUTTER;
  root.classList.remove('deck-measuring');

  if (naturalHeight <= 0 || availWidth <= 0 || availHeight <= 0) return;
  const zoom = Math.min(1, availWidth / DESIGN_WIDTH, (availHeight / naturalHeight) * SAFETY);
  root.style.setProperty('--deck-zoom', zoom.toFixed(4));
}

document.addEventListener('DOMContentLoaded', () => {
  fitDeck();
  const observer = new MutationObserver(fitDeck);
  document.querySelectorAll('.slide').forEach((slide) => {
    observer.observe(slide, { attributes: true, attributeFilter: ['class'] });
  });
  const container = document.querySelector('.presentation-container');
  if (container) new ResizeObserver(fitDeck).observe(container);
});
window.addEventListener('load', fitDeck);
window.addEventListener('resize', fitDeck);
