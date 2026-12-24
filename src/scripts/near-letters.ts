// 큰 글자는 포인터가 가까운 글자일수록 가늘어진다.
// 모든 페이지의 h1과 색 면의 제목은 저절로 걸리고, 그 밖의 큰 글자는 data-near를 붙인다.
const AREA = 'h1, .lesson-header h2, [data-near]';
const REACH = 1.75;
const EASE_MS = 70;
/** 굵기마다 글꼴이 하나씩 생기므로, 눈에 띄지 않는 만큼만 끊어 다시 쓴다. */
const STEP = 0.025;

interface Letter {
  el: HTMLElement | SVGElement;
  now: number;
  goal: number;
  shown: number;
  x: number;
  y: number;
  half: number;
}
interface Area {
  letters: Letter[];
  reach: number;
  rows: boolean;
}

const areas = new Map<Element, Area>();
const moving = new Set<Area>();
let active: Area | null = null;
let stale = true;
let pointer: PointerEvent | null = null;
let frame = 0;
let last = 0;

interface Face {
  name: string;
  url: string;
  ranges: number[][];
}
let faces: Face[] = [];
let ready = false;

const faceOf = (char: string) => {
  const code = char.codePointAt(0)!;
  return faces.find((face) => face.ranges.some(([from, to]) => code >= from && code <= to));
};

/** 본문 글꼴은 수십 조각이라 굵기를 바꿀 때마다 조각을 모두 다시 만든다. 큰 글자에는 그 글자가 든 조각만 따로 건다. */
async function prepare() {
  const roots = [...document.querySelectorAll(AREA)].filter((root) => root instanceof HTMLElement);
  if (!roots.length) return;
  const family = getComputedStyle(roots[0]).fontFamily.split(',')[0].replace(/["']/g, '');
  const sheets = [...document.styleSheets].filter((sheet) => !sheet.href || new URL(sheet.href).origin === location.origin);
  const urls = sheets.flatMap((sheet) => [...sheet.cssRules].flatMap((rule) =>
    rule instanceof CSSImportRule ? [new URL(rule.href, sheet.href ?? location.href).href] : []));
  for (const url of urls) {
    const css = await (await fetch(url)).text();
    for (const [, body] of css.matchAll(/@font-face\s*{([^}]*)}/g)) {
      const src = body.match(/url\(["']?([^"')]+)/)?.[1];
      const range = body.match(/unicode-range:([^;]+)/)?.[1];
      if (!src || !range || !body.includes(family)) continue;
      const ranges = range.split(',').map((part) => {
        const [from, to = from] = part.trim().slice(2).split('-');
        return [parseInt(from, 16), parseInt(to, 16)];
      });
      faces.push({ name: `near-${faces.length}`, url: new URL(src, url).href, ranges });
    }
  }
  const used = new Set([...roots.map((root) => root.textContent).join('').replace(/\s/g, '')].map(faceOf));
  const fonts = await Promise.all([...used].flatMap((face) =>
    face ? [new FontFace(face.name, `url("${face.url}")`, { weight: '400 1000' }).load()] : []));
  for (const font of fonts) document.fonts.add(font);
  ready = true;
  warm(roots, fonts.map((font) => font.family));
}

/** 처음 지나갈 때도 끊기지 않게, 쓸 굵기를 한가할 때 조금씩 만들어 둔다. */
function warm(roots: Element[], families: string[]) {
  const probe = document.createElement('div');
  probe.className = 'near-probe';
  probe.setAttribute('aria-hidden', 'true');
  probe.append(...families.map((family) => {
    const letter = document.createElement('span');
    letter.className = 'near-letter';
    letter.style.fontFamily = `"${family}"`;
    letter.textContent = String.fromCodePoint(faces.find((face) => face.name === family)!.ranges[0][0]);
    return letter;
  }));
  document.body.append(probe);
  const weights = [...new Set(roots.map((root) => getComputedStyle(root).fontWeight))];
  const jobs = weights.flatMap((weight) => Array.from({ length: 1 / STEP }, (_, i) => [weight, (i + 1) * STEP] as const));
  const next = () => {
    const job = jobs.pop();
    if (!job) return probe.remove();
    probe.style.setProperty('--weight', job[0]);
    probe.style.setProperty('--near', job[1].toFixed(3));
    void probe.offsetWidth;
    idle(next);
  };
  idle(next);
}
const idle = (job: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(job) : setTimeout(job, 50));

const isCode = (node: Node | null) => node instanceof Element && node.matches('code');

/** 글자마다 지금 폭을 잡아 두고 나눈다. 그래서 가늘어져도 옆 글자와 줄바꿈이 그대로다. */
function split(root: HTMLElement) {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.data.trim() && !node.parentElement!.closest('sup, code')) nodes.push(node);
  }
  const scale = root.getBoundingClientRect().width / root.offsetWidth || 1;
  const range = document.createRange();
  const pieces = nodes.map((node) => {
    const style = getComputedStyle(node.parentElement!);
    const size = parseFloat(style.fontSize) * scale;
    const parts: (string | HTMLElement)[] = [];
    let at = 0;
    const chunks = node.data.split(/(\s+)/);
    chunks.forEach((chunk, i) => {
      // 코드에 붙은 낱말은 나누면 코드와 떨어져 줄이 바뀌므로 그대로 둔다.
      const glued = (i === 0 && isCode(node.previousSibling)) || (i === chunks.length - 1 && isCode(node.nextSibling));
      if (!chunk.trim() || glued) {
        parts.push(chunk);
        at += chunk.length;
        return;
      }
      let word: HTMLElement | null = null;
      let line = 0;
      for (const char of chunk) {
        range.setStart(node, at);
        range.setEnd(node, (at += char.length));
        const box = range.getBoundingClientRect();
        // 낱말 가운데서 줄이 바뀐 자리는 그대로 끊어 둔다.
        if (!word || box.top - line > box.height / 2) {
          word = document.createElement('span');
          word.className = 'near-word';
          word.style.setProperty('--weight', style.fontWeight);
          parts.push(word);
          line = box.top;
        }
        const letter = document.createElement('span');
        letter.className = 'near-letter';
        letter.dataset.letter = '';
        letter.style.width = `${box.width / size}em`;
        letter.style.fontFamily = `"${faceOf(char)?.name}", ${style.fontFamily}`;
        letter.textContent = char;
        word.append(letter);
      }
    });
    return parts;
  });
  if (root.matches('h1, h2')) root.setAttribute('aria-label', root.innerText.replace(/\s+/g, ' ').trim());
  nodes.forEach((node, i) => node.replaceWith(...pieces[i]));
}

function open(root: Element): Area | null {
  let area = areas.get(root);
  if (!area) {
    if (root instanceof HTMLElement) {
      if (!ready) return null;
      split(root);
    }
    const letters = [...root.querySelectorAll<HTMLElement | SVGElement>('[data-letter]')].map((el) => ({
      el, now: 0, goal: 0, shown: 0, x: 0, y: 0, half: 0,
    }));
    area = { letters, reach: 0, rows: false };
    areas.set(root, area);
  }
  return area;
}

function measure(area: Area) {
  let total = 0;
  for (const letter of area.letters) {
    const box = letter.el.getBoundingClientRect();
    letter.x = box.left + box.width / 2;
    letter.y = box.top + box.height / 2;
    letter.half = box.height / 2;
    total += box.width;
  }
  area.reach = (REACH * total) / area.letters.length;
  const ys = area.letters.map((letter) => letter.y);
  area.rows = area.letters.length > 0 && Math.max(...ys) - Math.min(...ys) > area.letters[0].half * 1.5;
}

function release(area: Area) {
  for (const letter of area.letters) letter.goal = 0;
  moving.add(area);
}

function aim() {
  const target = pointer?.target instanceof Element ? pointer.target : null;
  // 목록 칸은 링크가 전체를 덮고 있어 칸에서 큰 글자를 찾는다.
  const root = target?.closest(AREA) ?? (target?.closest('.tile') ?? target?.closest('a'))?.querySelector(AREA);
  const area = root ? open(root) : null;
  if (active && active !== area) release(active);
  if (area && (area !== active || stale)) measure(area);
  stale = false;
  active = area;
  if (!area || !pointer) return;
  for (const letter of area.letters) {
    const dy = area.rows ? Math.max(0, Math.abs(pointer.clientY - letter.y) - letter.half) : 0;
    letter.goal = Math.max(0, 1 - Math.hypot(pointer.clientX - letter.x, dy) / area.reach);
  }
  moving.add(area);
}

function tick(time: number) {
  const k = 1 - Math.exp(-Math.min(time - last, 50) / EASE_MS);
  last = time;
  if (pointer) aim();
  pointer = null;
  for (const area of moving) {
    let settled = true;
    for (const letter of area.letters) {
      const gap = letter.goal - letter.now;
      letter.now = Math.abs(gap) < 0.005 ? letter.goal : letter.now + gap * k;
      if (letter.now !== letter.goal) settled = false;
      const shown = Math.round(letter.now / STEP) * STEP;
      if (shown === letter.shown) continue;
      letter.shown = shown;
      if (shown) letter.el.style.setProperty('--near', shown.toFixed(3));
      else letter.el.style.removeProperty('--near');
    }
    if (settled) moving.delete(area);
  }
  frame = moving.size ? requestAnimationFrame(tick) : 0;
}

function wake() {
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

function leave() {
  pointer = null;
  if (!active) return;
  release(active);
  active = null;
  wake();
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.addEventListener('pointermove', (e) => {
    pointer = e;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  document.addEventListener('pointercancel', leave);
  document.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && leave());
  document.addEventListener('scroll', () => (stale = true), { passive: true, capture: true });
  addEventListener('resize', () => (stale = true));
  document.fonts.ready.then(() => idle(() => void prepare().catch(() => {})));
}
