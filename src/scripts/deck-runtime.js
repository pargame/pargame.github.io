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
    el.textContent = `${current} / ${slides.length}`;
  });
}

function onSlideChange() {
  updateProgress();
  fitDeck();
}

let currentSlide = 1;

function showSlide(number) {
  const slides = document.querySelectorAll('.slide');
  currentSlide = Math.min(Math.max(number, 1), slides.length);
  simStopAuto();
  hidePacket();
  slides.forEach((slide, i) => slide.classList.toggle('active', i + 1 === currentSlide));
  document.getElementById('prevSlideBtn').disabled = currentSlide === 1;
  document.getElementById('nextSlideBtn').disabled = currentSlide === slides.length;
  if (simIsOpen()) simDraw();
}
const nextSlide = () => showSlide(currentSlide + 1);
const prevSlide = () => showSlide(currentSlide - 1);

// 시뮬레이터. 묶음의 script.js는 defineSim만 부르고, render가 simScenario와 simStep을 읽어 화면을 그린다.
const AUTO_DELAY = 2200;
let sim = null;
let simScenario = 0;
let simStep = 0;
let simTimer = null;

/** last(): 마지막 단계 번호, render(moved): 앞으로 나아갔을 때만 moved가 참 */
function defineSim(options) {
  sim = { delay: AUTO_DELAY, ...options };
}
const simIsOpen = () => Boolean(sim && document.getElementById('sim-next-btn').closest('.slide.active'));

function simDraw(moved = false) {
  sim.render(moved);
  document.getElementById('sim-prev-btn').disabled = simStep === 0;
  document.getElementById('sim-next-btn').textContent = simStep === sim.last() ? '처음부터 다시' : '다음 단계';
}
function simGo(step) {
  simStep = step;
  simDraw(true);
}
function simNext() {
  if (simStep < sim.last()) simGo(simStep + 1);
  else simReset();
}
function simPrev() {
  if (simStep === 0) return;
  simStep -= 1;
  simDraw();
}
function simReset() {
  simStopAuto();
  hidePacket();
  simStep = 0;
  simDraw();
}
function simSetScenario(index) {
  simScenario = index;
  document.querySelectorAll('.btn-scenario').forEach((button, i) => button.classList.toggle('active', i === index));
  simReset();
}
function simToggleAuto() {
  if (simTimer) return simStopAuto();
  document.getElementById('sim-auto-btn').textContent = '정지';
  simTimer = setInterval(simNext, sim.delay);
}
function simStopAuto() {
  if (!simTimer) return;
  clearInterval(simTimer);
  simTimer = null;
  document.getElementById('sim-auto-btn').textContent = '자동';
}

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** tokens: [찾을 식, 입힐 클래스] 목록. 주석과 숫자는 모든 묶음이 같아 여기서 입힌다. */
function simRenderCode(lines, tokens, activeLine) {
  const paint = (text) => {
    const html = escapeHtml(text);
    if (html.trim().startsWith('//')) return `<span class="tok-comment">${html}</span>`;
    return [...tokens, [/\b(\d+)\b/g, 'tok-num']].reduce((out, [pattern, name]) => out.replace(pattern, `<span class="${name}">$1</span>`), html);
  };
  document.getElementById('sim-code-view').innerHTML = lines.map(({ text, hint }, i) => `<div class="code-line ${i === activeLine ? 'current' : ''}">
    <span class="code-num">${i + 1}</span>
    <span class="code-text">${paint(text)}</span>
    ${hint ? `<span class="code-hint">${escapeHtml(hint)}</span>` : ''}
  </div>`).join('');
}

// 값이 한 칸에서 다른 칸으로 옮겨 가는 표시
const PACKET_MS = 600;
let packetTimer = null;

function hidePacket() {
  clearTimeout(packetTimer);
  const packet = document.getElementById('sim-packet');
  if (!packet) return;
  packet.style.transition = 'none';
  packet.style.opacity = '0';
}
function launchPacket(fromId, toId, text, tone, onArrive) {
  hidePacket();
  const packet = document.getElementById('sim-packet');
  const stage = packet.parentElement;
  const origin = stage.getBoundingClientRect();
  const scale = origin.width / stage.offsetWidth;
  const moveTo = (id) => {
    const box = document.getElementById(id).getBoundingClientRect();
    packet.style.left = `${(box.left + box.width / 2 - origin.left) / scale}px`;
    packet.style.top = `${(box.top + box.height / 2 - origin.top) / scale}px`;
  };
  packet.textContent = text;
  packet.style.setProperty('--tone', tone);
  moveTo(fromId);
  void packet.offsetWidth;
  packet.style.transition = 'left 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease';
  packet.style.opacity = '1';
  moveTo(toId);
  packetTimer = setTimeout(() => {
    packet.style.transition = 'opacity 0.2s ease';
    packet.style.opacity = '0';
    onArrive?.();
  }, PACKET_MS);
}

const SIM_KEYS = {
  Enter: simNext, ArrowDown: simNext, ' ': simNext,
  ArrowUp: simPrev, p: simToggleAuto, r: simReset,
};
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowRight') return nextSlide();
  if (e.key === 'ArrowLeft') return prevSlide();
  const act = simIsOpen() && (SIM_KEYS[e.key] ?? SIM_KEYS[e.key.toLowerCase()]);
  if (!act) return;
  e.preventDefault();
  act();
});

document.addEventListener('DOMContentLoaded', () => {
  showSlide(1);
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
