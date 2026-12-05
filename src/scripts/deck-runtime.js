const DESIGN_WIDTH = 1100;
const FIT_BELOW_WIDTH = 900;
const FIT_BELOW_HEIGHT = 600;
const GUTTER = 16;
const SAFETY = 0.97;

function fitDeck() {
  const root = document.documentElement;
  const isCompact = window.innerWidth < FIT_BELOW_WIDTH || window.innerHeight < FIT_BELOW_HEIGHT;
  if (!isCompact) {
    root.classList.remove('deck-fit', 'deck-landscape');
    root.style.removeProperty('--deck-zoom');
    return;
  }
  root.classList.add('deck-fit');
  root.classList.toggle('deck-landscape', window.innerWidth > window.innerHeight);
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

function updateProgress() {
  const slides = [...document.querySelectorAll('.slide')];
  const current = slides.findIndex((slide) => slide.classList.contains('active')) + 1;
  if (current < 1) return;
  document.querySelectorAll('[data-deck-progress]').forEach((el) => {
    const text = `${current} / ${slides.length}`;
    el.textContent = el.dataset.deckProgress === 'full' ? `Slide ${text}` : text;
  });
}

function onSlideChange() {
  updateProgress();
  fitDeck();
}

document.addEventListener('DOMContentLoaded', () => {
  onSlideChange();
  const observer = new MutationObserver(onSlideChange);
  document.querySelectorAll('.slide').forEach((slide) => {
    observer.observe(slide, { attributes: true, attributeFilter: ['class'] });
  });
  const container = document.querySelector('.presentation-container');
  if (container) new ResizeObserver(fitDeck).observe(container);
});
window.addEventListener('load', fitDeck);
window.addEventListener('resize', fitDeck);
