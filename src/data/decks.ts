export interface Deck {
  slug: string;
  part: number;
  title: string;
  pageTitle: string;
  hint: string;
}

export const decks: Deck[] = [
  {
    slug: "01-registers",
    part: 1,
    title: "Process & CPU Register Studio",
    pageTitle: "CPU Architecture: Process & Registers",
    hint: "키보드 방향키 [←] [→] 또는 [Space] 로 넘길 수 있습니다",
  },
  {
    slug: "02-cycle",
    part: 2,
    title: "Instruction Cycle & Clock Studio",
    pageTitle: "CPU Architecture: Instruction Cycle & Clock Studio",
    hint: "⌨️ 단축키: <b>[←] [→]</b> 슬라이드 이동 &nbsp;|&nbsp; <b>[Enter] / [↓]</b> 시뮬레이터 다음 &nbsp;|&nbsp; <b>[↑]</b> 이전 &nbsp;|&nbsp; <b>[P]</b> 자동재생 &nbsp;|&nbsp; <b>[R]</b> 초기화",
  },
  {
    slug: "03-paging",
    part: 3,
    title: "Virtual Memory & MMU Paging Studio",
    pageTitle: "CPU Architecture: Virtual Memory & MMU Paging Studio",
    hint: "⌨️ 단축키: <b>[←] [→]</b> 슬라이드 이동 &nbsp;|&nbsp; <b>[Enter] / [↓]</b> 시뮬레이터 다음 &nbsp;|&nbsp; <b>[↑]</b> 이전 &nbsp;|&nbsp; <b>[P]</b> 자동재생 &nbsp;|&nbsp; <b>[R]</b> 초기화",
  },
  {
    slug: "04-stack",
    part: 4,
    title: "Call Stack & Stack Frame Studio",
    pageTitle: "CPU Architecture: Call Stack & Stack Frame Studio",
    hint: "⌨️ 단축키: <b>[←] [→]</b> 슬라이드 이동 &nbsp;|&nbsp; <b>[Enter] / [↓]</b> 시뮬레이터 다음 &nbsp;|&nbsp; <b>[↑]</b> 이전 &nbsp;|&nbsp; <b>[P]</b> 자동재생 &nbsp;|&nbsp; <b>[R]</b> 초기화",
  },
  {
    slug: "05-heap",
    part: 5,
    title: "Dynamic Allocation & Heap Memory Studio",
    pageTitle: "CPU Architecture: Dynamic Allocation & Heap Memory Studio",
    hint: "⌨️ 단축키: <b>[←] [→]</b> 슬라이드 이동 &nbsp;|&nbsp; <b>[Enter] / [↓]</b> 시뮬레이터 다음 &nbsp;|&nbsp; <b>[↑]</b> 이전 &nbsp;|&nbsp; <b>[P]</b> 자동재생 &nbsp;|&nbsp; <b>[R]</b> 초기화",
  },
  {
    slug: "06-cache",
    part: 6,
    title: "Cache Hierarchy & Locality Studio",
    pageTitle: "CPU Architecture: Cache Memory & Locality Studio",
    hint: "⌨️ 단축키: <b>[←] [→]</b> 슬라이드 이동 &nbsp;|&nbsp; <b>[Enter] / [↓]</b> 시뮬레이터 다음 &nbsp;|&nbsp; <b>[↑]</b> 이전 &nbsp;|&nbsp; <b>[P]</b> 자동재생 &nbsp;|&nbsp; <b>[R]</b> 초기화",
  },
  {
    slug: "07-pipeline",
    part: 7,
    title: "Instruction Pipeline Studio",
    pageTitle: "CPU Architecture: Instruction Pipeline & Branch Prediction Studio",
    hint: "슬라이드 이동: <b>←</b> <b>→</b> &nbsp;|&nbsp; 스튜디오 조작: <b>Enter</b> <b>Space</b> <b>↓</b> (다음) / <b>↑</b> (이전) / <b>P</b> (자동) / <b>R</b> (초기화)",
  },
];
