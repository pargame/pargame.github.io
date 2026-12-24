// 굵기가 바뀌는 큰 글자에 쓸 글꼴.
// 본문 글꼴은 수십 조각이라 굵기를 바꿀 때마다 조각을 모두 다시 만든다. 그래서 그 글자가 든 조각만 따로 건다.

/** 굵기마다 글꼴이 하나씩 생기므로, 눈에 띄지 않는 만큼만 끊어 다시 쓴다. */
export const STEP = 0.025;

interface Face {
  name: string;
  url: string;
  ranges: number[][];
}
let faces: Face[] = [];
let ready = false;

export const isReady = () => ready;

const faceOf = (char: string) => {
  const code = char.codePointAt(0)!;
  return faces.find((face) => face.ranges.some(([from, to]) => code >= from && code <= to));
};
export const familyOf = (char: string, rest: string) => {
  const face = faceOf(char);
  return face ? `"${face.name}", ${rest}` : rest;
};

const idle = (job: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(job) : setTimeout(job, 50));

/** 페이지가 @import로 부른 글꼴 CSS의 주소. 주소는 styles/base.css에만 적는다. */
function importedSheets() {
  const own = [...document.styleSheets].filter((sheet) => !sheet.href || new URL(sheet.href).origin === location.origin);
  return own.flatMap((sheet) => [...sheet.cssRules].flatMap((rule) =>
    rule instanceof CSSImportRule ? [new URL(rule.href, sheet.href ?? location.href).href] : []));
}

async function readFaces(family: string): Promise<Face[]> {
  for (const url of importedSheets()) {
    const css = await (await fetch(url)).text();
    const found = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].flatMap(([, body], i) => {
      const src = body.match(/url\(["']?([^"')]+)/)?.[1];
      const range = body.match(/unicode-range:([^;]+)/)?.[1];
      if (!src || !range || !body.includes(family)) return [];
      const ranges = range.split(',').map((part) => {
        const [from, to = from] = part.trim().slice(2).split('-');
        return [parseInt(from, 16), parseInt(to, 16)];
      });
      return [{ name: `near-${i}`, url: new URL(src, url).href, ranges }];
    });
    if (found.length) return found;
  }
  return [];
}

async function load(roots: HTMLElement[]) {
  faces = await readFaces(getComputedStyle(roots[0]).fontFamily.split(',')[0].replace(/["']/g, ''));
  const chars = new Set(roots.map((root) => root.textContent).join('').replace(/\s/g, ''));
  const used = [...new Set([...chars].map(faceOf))].filter((face) => face !== undefined);
  const fonts = await Promise.all(used.map((face) => new FontFace(face.name, `url("${face.url}")`, { weight: '400 1000' }).load()));
  for (const font of fonts) document.fonts.add(font);
  ready = true;
  warm(roots, used);
}

/** 처음 지나갈 때도 끊기지 않게, 쓸 굵기를 한가할 때 조금씩 만들어 둔다. */
function warm(roots: HTMLElement[], used: Face[]) {
  const probe = document.createElement('div');
  probe.className = 'near-probe';
  probe.setAttribute('aria-hidden', 'true');
  probe.append(...used.map((face) => {
    const letter = document.createElement('span');
    letter.className = 'near-letter';
    letter.style.fontFamily = `"${face.name}"`;
    letter.textContent = String.fromCodePoint(face.ranges[0][0]);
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

/** 글꼴을 받지 못하면 글자는 반응하지 않고 그대로 보인다. */
export function prepareFonts(roots: HTMLElement[]) {
  if (roots.length) document.fonts.ready.then(() => idle(() => void load(roots).catch(() => {})));
}
