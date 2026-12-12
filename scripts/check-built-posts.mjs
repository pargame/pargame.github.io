import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const postsDistDir = join(root, 'dist/posts');

const postFiles = readdirSync(postsDistDir)
  .map((name) => join(postsDistDir, name))
  .filter((p) => statSync(p).isDirectory())
  .map((dir) => join(dir, 'index.html'))
  .filter((p) => existsSync(p));

const errors = [];

for (const file of postFiles) {
  const rel = relative(root, file);
  const html = readFileSync(file, 'utf8');
  if (/<meta\s+http-equiv="refresh"/i.test(html) && !/class="[^"]*\bpost-article\b/i.test(html)) continue;
  const startMatch = html.match(/<article\b[^>]*class="[^"]*\bpost-article\b[^"]*"[^>]*>/i);
  const endIdx = html.lastIndexOf('</article>');
  if (!startMatch || startMatch.index === undefined || endIdx <= startMatch.index) {
    errors.push(`${rel}: <article class="post-article"> 본문 영역을 찾지 못했습니다`);
    continue;
  }

  const body = html.slice(startMatch.index + startMatch[0].length, endIdx);
  const stripped = body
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
console.log(`포스트 빌드 결과 검증 통과 (${postFiles.length}개 포스트)`);
