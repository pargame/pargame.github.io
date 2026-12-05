const DESIGN_WIDTH = 1100;
const FIT_BELOW = 900;
const GUTTER = 16;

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

  root.style.setProperty('--deck-zoom', '1');
  const naturalHeight = slide.getBoundingClientRect().height;
  const availWidth = container.clientWidth - GUTTER;
  const availHeight = container.clientHeight - GUTTER;
  const zoom = Math.min(1, availWidth / DESIGN_WIDTH, availHeight / naturalHeight);
  root.style.setProperty('--deck-zoom', zoom.toFixed(4));
}

document.addEventListener('DOMContentLoaded', () => {
  fitDeck();
  const observer = new MutationObserver(fitDeck);
  document.querySelectorAll('.slide').forEach((slide) => {
    observer.observe(slide, { attributes: true, attributeFilter: ['class'] });
  });
});
window.addEventListener('load', fitDeck);
window.addEventListener('resize', fitDeck);
