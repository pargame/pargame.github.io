const DESIGN_WIDTH = 1100;
const FIT_BELOW = 900;
const GUTTER = 16;

function fitDeckToWidth() {
  const root = document.documentElement;
  const width = window.innerWidth;
  if (width < FIT_BELOW) {
    root.classList.add('deck-fit');
    root.style.setProperty('--deck-zoom', ((width - GUTTER) / DESIGN_WIDTH).toFixed(4));
  } else {
    root.classList.remove('deck-fit');
    root.style.removeProperty('--deck-zoom');
  }
}

fitDeckToWidth();
window.addEventListener('resize', fitDeckToWidth);
