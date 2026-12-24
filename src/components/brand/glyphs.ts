// 로고 글자의 뼈대 선. 굵기는 stroke-width로 정한다. 가장 굵을 때(30) 곡선과 곧은 획의 끝이 1·99·143에서 만난다.
interface Glyph {
  char: string;
  width: number;
  /** 다음 글자까지 덜 띄울 폭 */
  tuck?: number;
  paths: string[];
  bar?: string;
}

const bowl = 'M68 50 A34 34 0 1 1 0 50 A34 34 0 1 1 68 50 Z';
const a: Glyph = { char: 'a', width: 68, paths: [bowl, 'M68 1 V99'] };

export const p: Glyph = { char: 'p', width: 68, paths: [bowl, 'M0 1 V143'] };

export const wordmark: Glyph[] = [
  p,
  a,
  { char: 'r', width: 42, tuck: 16, paths: ['M0 1 V99', 'M0 52 A36 36 0 0 1 36 16 H42'] },
  { char: 'g', width: 68, paths: [bowl, 'M68 1 V94 A34 34 0 0 1 34 128 H8'] },
  a,
  { char: 'm', width: 120, paths: ['M0 1 V99', 'M0 46 A30 30 0 0 1 60 46 V99', 'M60 46 A30 30 0 0 1 120 46 V99'] },
  { char: 'e', width: 68, paths: ['M68 57 V50 A34 34 0 1 0 58 74'], bar: 'M0 50 H68' },
];
