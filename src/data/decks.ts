import type { Tone } from './projects';

export interface Deck {
  slug: string;
  part: number;
  title: string;
  hint: string;
  cover: { tone: Tone; text: string };
}

const key = (keys: string, action: string) => `<span><b>${keys}</b> ${action}</span>`;
const SLIDE_HINT = key('← →', '슬라이드 이동');
const SIM_HINT = [
  SLIDE_HINT,
  key('Enter ↓', '시뮬레이터 다음'),
  key('↑', '이전'),
  key('P', '자동 재생'),
  key('R', '초기화'),
].join('');

export const decks: Deck[] = [
  {
    slug: '01-registers',
    part: 1,
    title: '프로세스와 CPU 레지스터',
    hint: key('← → Space', '슬라이드 이동'),
    cover: { tone: 'blue', text: 'x0–x30' },
  },
  { slug: '02-cycle', part: 2, title: '명령어 사이클과 클럭', hint: SIM_HINT, cover: { tone: 'orange', text: 'CLK' } },
  { slug: '03-paging', part: 3, title: '가상 메모리와 MMU 페이징', hint: SIM_HINT, cover: { tone: 'green', text: 'TLB' } },
  { slug: '04-stack', part: 4, title: '콜 스택과 스택 프레임', hint: SIM_HINT, cover: { tone: 'purple', text: 'LIFO' } },
  { slug: '05-heap', part: 5, title: '동적 할당과 힙 메모리', hint: SIM_HINT, cover: { tone: 'pink', text: 'new' } },
  { slug: '06-cache', part: 6, title: '캐시 계층과 지역성', hint: SIM_HINT, cover: { tone: 'yellow', text: '64B' } },
  { slug: '07-pipeline', part: 7, title: '명령어 파이프라인과 분기 예측', hint: SIM_HINT, cover: { tone: 'gray', text: 'IF→WB' } },
];
