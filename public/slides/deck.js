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

const SWIPE_MIN_DISTANCE = 50;
let touchStart = null;

window.addEventListener('touchstart', (e) => {
  touchStart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
}, { passive: true });

window.addEventListener('touchcancel', () => {
  touchStart = null;
}, { passive: true });

window.addEventListener('touchend', (e) => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) < SWIPE_MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  if (dx < 0) window.nextSlide?.();
  else window.prevSlide?.();
}, { passive: true });
