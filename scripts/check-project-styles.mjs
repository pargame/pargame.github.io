// 디자인 배선 검사 (npm run build 전에 실행). 규칙의 뜻은 docs/site.json의 design 참고.
// 1. 색은 토큰 파일에서만 정하고, 정의한 변수만 쓴다. 금지한 장식을 쓰지 않는다.
// 2. 페이지와 부품은 공용 CSS의 선택자를 다시 정의하지 않는다.
// 3. 같은 규칙(선택자 + 선언)이 두 파일 이상의 <style>에 있으면 복사로 본다.
// 4. 아무 데서도 안 쓰는 클래스와 토큰은 남겨 두지 않는다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const sharedDir = join(srcDir, 'styles');
// 색을 직접 적을 수 있는 파일: 토큰 원본과 그림 자체인 부품
const COLOR_FILES = ['styles/tokens.css', 'styles/slides/deck-theme.css', 'components/projects/WaxBall.astro'];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const srcPath = (file) => relative(srcDir, file).replaceAll('\\', '/');

function unglobal(s) {
  let out = '';
  let i = 0;
  for (;;) {
    const k = s.indexOf(':global(', i);
    if (k < 0) return out + s.slice(i);
    out += s.slice(i, k);
    let j = k + 8;
    let depth = 1;
    const start = j;
    while (depth) {
      if (s[j] === '(') depth++;
      else if (s[j] === ')') depth--;
      j++;
    }
    out += s.slice(start, j - 1);
    i = j;
  }
}

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const normBody = (b) => b.split(';').map(norm).filter(Boolean).join('; ');

function parse(css, ctx = '') {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let i = 0;
  while (i < css.length) {
    const k = css.indexOf('{', i);
    if (k < 0) break;
    const sel = norm(css.slice(i, k));
    let depth = 0;
    let j = k;
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}' && --depth === 0) break;
    }
    const body = css.slice(k + 1, j);
    if (/^@(media|supports|container)/.test(sel)) rules.push(...parse(body, sel));
    else if (!sel.startsWith('@')) rules.push({ ctx, sel: norm(unglobal(sel)), body: normBody(body) });
    i = j + 1;
  }
  return rules;
}

const styleBlocks = (text) =>
  [...text.matchAll(/<style(?![^>]*is:global)[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');

const errors = [];
const sources = walk(srcDir)
  .filter((f) => /\.(css|astro|html|js|ts|mdx)$/.test(f))
  .map((file) => ({ file, path: srcPath(file), text: readFileSync(file, 'utf8') }));
const cssOf = ({ path, text }) =>
  (path.endsWith('.css')
    ? text
    : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
  ).replace(/\/\*[\s\S]*?\*\//g, '');

const defined = new Set(sources.flatMap(({ text }) => [...text.matchAll(/(--[\w-]+)(?:['"]?\s*:|['"]\s*,)/g)].map((m) => m[1])));
const BANNED = [
  [/border-(?:left|right|top|bottom|inline-start|inline-end|block-start|block-end)(?:-width)?\s*:[^;}]*?\b(?:[3-9]|\d{2,})px/g, '색 띠 테두리'],
  [/background-clip\s*:\s*text/g, '글자 그라데이션'],
  [/text-shadow\s*:(?!\s*none)/g, '글자 그림자'],
  [/box-shadow\s*:(?!\s*none)/g, '그림자'],
  [/border-radius\s*:\s*999?px/g, '알약 모양'],
  [/text-transform\s*:\s*uppercase/g, '대문자 머리표'],
];
for (const source of sources) {
  const css = cssOf(source);
  for (const [, name] of css.matchAll(/var\((--[\w-]+)\s*\)/g)) {
    if (!defined.has(name)) errors.push(`src/${source.path}: 정의되지 않은 변수 ${name}`);
  }
  if (COLOR_FILES.includes(source.path)) continue;
  for (const [color] of css.matchAll(/#[0-9a-f]{3,8}\b(?=[^{}]*[;}])|\b(?:rgb|hsl)a?\([^)]*\)/gi)) {
    errors.push(`src/${source.path}: 색 직접 지정 ${color} (토큰을 쓰세요)`);
  }
  for (const [pattern, label] of BANNED) {
    for (const [found] of css.matchAll(pattern)) errors.push(`src/${source.path}: ${label} 금지 "${norm(found)}"`);
  }
}

// 도구가 만들어 내는 클래스는 소스에 이름이 없다.
const GENERATED_CLASSES = ['astro-code', 'astro-code-themes'];
const isDeckOwn = ({ path }) => path.startsWith('slides/');
const markup = sources
  .filter(({ path }) => !path.endsWith('.css'))
  .map(({ text }) => text.replace(/<style[\s\S]*?<\/style>/g, ''))
  .join('\n');
const words = new Set(markup.match(/[\w-]+/g));
for (const source of sources.filter((s) => !isDeckOwn(s))) {
  const selectors = parse(cssOf(source)).map((r) => r.sel).join(' ');
  for (const name of new Set([...selectors.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]))) {
    if (!words.has(name) && !GENERATED_CLASSES.includes(name)) errors.push(`src/${source.path}: 안 쓰는 클래스 .${name}`);
  }
}
const used = new Set(sources.flatMap(({ text }) => [...text.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])));
const tokens = sources.find((s) => s.path === 'styles/tokens.css');
for (const [, name] of cssOf(tokens).matchAll(/(?:^|[;{])\s*(--[\w-]+)\s*:/g)) {
  if (!used.has(name)) errors.push(`src/${tokens.path}: 안 쓰는 토큰 ${name}`);
}

const shared = new Map();
for (const { file, path, text } of sources.filter((s) => s.file.startsWith(sharedDir))) {
  shared.set(path.split('/').pop(), new Set(parse(text).map((r) => `${r.ctx}|${r.sel}`)));
}
const alwaysShared = ['ui.css'];

const seen = new Map();
for (const { path, text } of sources.filter((s) => s.path.endsWith('.astro'))) {
  const rules = parse(styleBlocks(text));
  const imports = [...text.matchAll(/import ['"][^'"]*styles\/(?:[\w-]+\/)?([\w-]+\.css)['"]/g)].map((m) => m[1]);
  for (const name of [...alwaysShared, ...imports]) {
    for (const r of rules) {
      if (shared.get(name)?.has(`${r.ctx}|${r.sel}`)) {
        errors.push(`src/${path}: 공용 선택자 재정의 금지 "${r.sel}"${r.ctx ? ` (${r.ctx})` : ''} (${name}에 있음)`);
      }
    }
  }
  for (const r of rules) {
    const sig = `${r.ctx}|${r.sel}|${r.body}`;
    if (!seen.has(sig)) seen.set(sig, new Set());
    seen.get(sig).add(path);
  }
}
for (const [sig, files] of seen) {
  if (files.size > 1) {
    const [ctx, sel] = sig.split('|');
    errors.push(`복사된 규칙 "${sel}"${ctx ? ` (${ctx})` : ''}: ${[...files].join(', ')} (src/styles의 공용 CSS로 옮기세요)`);
  }
}

// MDX 포스팅 마크다운 파싱 안전성 검사 (docs/site.json의 mdx-traps)
const postsDir = join(root, 'src/pages/posts');
for (const name of readdirSync(postsDir).filter((n) => n.endsWith('.mdx'))) {
  const file = join(postsDir, name);
  const rel = relative(root, file);
  const lines = readFileSync(file, 'utf8').split('\n');
  let fenceChar = '';
  let fenceLen = 0;
  let inFrontmatter = false;
  lines.forEach((raw, idx) => {
    const lineNo = idx + 1;
    if (idx === 0 && raw.trim() === '---') { inFrontmatter = true; return; }
    if (inFrontmatter) { if (raw.trim() === '---') inFrontmatter = false; return; }
    const fenceMatch = raw.trim().match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const ch = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (!fenceChar) { fenceChar = ch; fenceLen = len; return; }
      if (ch === fenceChar && len >= fenceLen && raw.trim().slice(len).trim() === '') {
        fenceChar = '';
        fenceLen = 0;
        return;
      }
    }
    if (fenceChar) return;
    if (/`\*+[가-힣]/.test(raw)) {
      errors.push(`${rel}:${lineNo}: CommonMark 강조 기호(*) + 인라인 코드 + 한국어 조사 충돌 — <strong>/<em> 사용 또는 코드 밖 분리 필요`);
    }
    const prose = raw.replace(/`[^`]*`/g, '').replace(/<[^>]+>/g, '');
    if (/["'“”)\]]\*+[가-힣]/.test(prose)) {
      errors.push(`${rel}:${lineNo}: CommonMark 강조 기호(*) + 따옴표/괄호 + 한국어 조사 충돌 — <em>/<strong> 사용 또는 따옴표 분리 필요`);
    }
    const tildes = prose.match(/(?<!~)~(?!~)/g);
    if (tildes && tildes.length >= 2) {
      errors.push(`${rel}:${lineNo}: GFM 단일 물결표(~) 2개 이상으로 취소선 오파싱 위험 — en-dash(–) 사용 필요`);
    }
  });
}

if (errors.length) {
  console.error(`스타일 검사 실패 (${errors.length}건)\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('스타일 검사 통과');
