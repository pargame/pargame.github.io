// 포인터가 가까운 글자일수록 --near를 1에 가깝게 준다. 글자가 어떻게 바뀔지는 각 부품의 스타일이 정한다.
const REACH = 1.75;
let active: Element | null = null;
let frame = 0;

const lettersOf = (area: Element) => [...area.querySelectorAll<HTMLElement | SVGElement>('[data-letter]')];

function reset() {
  cancelAnimationFrame(frame);
  if (active) for (const letter of lettersOf(active)) letter.style.removeProperty('--near');
  active = null;
}

function follow(x: number, y: number) {
  const area = document.elementsFromPoint(x, y).map((el) => el.closest('[data-near]')).find(Boolean) ?? null;
  if (area !== active) reset();
  active = area;
  if (!area) return;
  const letters = lettersOf(area);
  const boxes = letters.map((letter) => letter.getBoundingClientRect());
  const reach = (REACH * (boxes[boxes.length - 1].right - boxes[0].left)) / boxes.length;
  letters.forEach((letter, i) => {
    const center = boxes[i].left + boxes[i].width / 2;
    letter.style.setProperty('--near', Math.max(0, 1 - Math.abs(x - center) / reach).toFixed(3));
  });
}

if (document.querySelector('[data-near]') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.addEventListener('pointermove', (e) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => follow(e.clientX, e.clientY));
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
  document.addEventListener('pointercancel', reset);
  document.addEventListener('scroll', reset, { passive: true });
}
