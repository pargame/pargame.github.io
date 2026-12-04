import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const postsDistDir = join(root, 'dist/posts');

const walkHtml = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walkHtml(p);
    return name.endsWith('.html') ? [p] : [];
  });

const errors = [];

for (const file of walkHtml(postsDistDir)) {
  const rel = relative(root, file);
  const html = readFileSync(file, 'utf8');
  const scopeMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  if (!scopeMatch) continue;

  const stripped = scopeMatch[1]
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, '')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, '');

  const delMatches = [...stripped.matchAll(/<del\b[^>]*>([\s\S]*?)<\/del>/gi)];
  for (const m of delMatches) {
    const sample = m[1].replace(/<[^>]+>/g, '').trim().slice(0, 40);
    errors.push(`${rel}: 의도치 않은 <del> 취소선 렌더링 감지 ("${sample}")`);
  }

  const prose = stripped.replace(/<[^>]+>/g, ' ');
  const starMatches = [...prose.matchAll(/.{0,16}\*+.{0,16}/g)];
  for (const m of starMatches) {
    const sample = m[0].replace(/\s+/g, ' ').trim();
    errors.push(`${rel}: <code>/<pre> 밖 미변환 '*' 문자 감지 ("${sample}")`);
  }
}

if (errors.length) {
  console.error(`포스트 빌드 결과 검증 실패 (${errors.length}건)\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('포스트 빌드 결과 검증 통과');
