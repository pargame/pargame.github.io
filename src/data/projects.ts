// 프로젝트 목록(/projects)과 홈 대표 프로젝트가 함께 쓰는 프로젝트 메타데이터.

export type Tone = 'blue' | 'green' | 'yellow' | 'pink' | 'purple' | 'orange' | 'gray';

export interface ProjectItem {
  slug: string;
  title: string;
  state: 'done' | 'active' | 'design';
  kind: string;
  summary: string;
  tags: string[];
  github: string | null;
  live?: string | null;
  /** 표지 바탕색 */
  tone: Tone;
  /** 대표 이미지가 없을 때 표지에 크게 쓰는 글자 */
  coverText?: string;
  image?: {
    src: string;
    alt: string;
    /** 앱 화면은 바탕 위에 띄우고(기본), 게임·3D 화면은 꽉 채운다. */
    fit?: 'fill';
  };
  docs: { path: string; type: string }[];
  start: string;
  end: string;
}

export const projects: ProjectItem[] = [
  {
    slug: 'fungal-space-conquest',
    tone: 'blue',
    docs: [{ path: 'gdd', type: '기획서' }, { path: 'devlog', type: '포트폴리오' }],
    start: '2026-11-19',
    end: '2026-11-26',
    title: '곰팡이 우주 정복 대작전',
    state: 'done',
    kind: '언리얼 엔진 5.9 게임',
    summary:
      '균류 세포로 성장해 자신을 쫓던 포식자를 사냥하는 Unreal Engine 5.9 C++ 무중력 미니게임입니다. <strong>포식자 6마리 처치와 미네랄 200개 수집</strong>에 걸린 시간을 겨루며, 기획서와 기술 개발기로 정리했습니다.',
    tags: ['#UE5_9', '#AttackTicketAI', '#ZeroTickAbilityOOP', '#TwoTierChaosPhysics', '#M4_16GB'],
    github: 'https://github.com/pargame/FungalSpaceConquest',
    image: {
      src: '/images/projects/fungal-space-conquest/blog-pie-idle.png',
      alt: 'UE 5.9 Lvl_Main 우주 공간에서 부유 중인 곰팡이 우주 정복 대작전 PIE 뷰포트',
      fit: 'fill',
    },
  },
  {
    slug: 'whynode',
    tone: 'purple',
    docs: [{ path: 'spec', type: '기능 명세' }, { path: 'portfolio', type: '기술 개발기' }],
    start: '2026-10-23',
    end: '2026-11-25',
    title: 'WhyNode (와이노드)',
    state: 'done',
    kind: 'macOS 앱',
    summary:
      '주제를 입력하면 AI가 짧은 답변과 이어지는 질문을 제안하는 macOS 마인드맵 앱입니다. 질문을 고를 때마다 무한 캔버스의 지식 트리가 넓어집니다.',
    tags: ['#SwiftUI', '#macOS', '#Canvas', '#ForceDirectedGraph'],
    github: 'https://github.com/pargame/whynode',
    image: {
      src: '/images/projects/whynode/00-map-overview.png',
      alt: 'WhyNode 무한 캔버스 위 지식 트리 전체 화면',
    },
  },
  {
    slug: 'semantic-rhi-cube',
    tone: 'blue',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-11-29',
    end: '2026-11-29',
    title: 'Semantic RHI Cube',
    state: 'done',
    kind: 'C++23 그래픽스 실험실',
    summary:
      '렌더링을 0~9단계로 나눈 설계를 얇은 RHI(그래픽스 API 공통 계층)로 구현한 실험실입니다. 같은 렌더러를 Metal, Vulkan, Direct3D 12에서 실행하고 단계마다 값을 바꾸어 볼 수 있습니다.',
    tags: ['#Cpp23', '#ThinRHI', '#Metal', '#Vulkan', '#Direct3D12'],
    github: 'https://github.com/pargame/semantic-rhi-cube',
    image: {
      src: '/images/projects/semantic-rhi-cube/stage0-live-default.png',
      alt: 'Semantic RHI Cube Stage 0 실행 환경 패널과 PBR 큐브 실행 화면',
      fit: 'fill',
    },
  },
  {
    slug: 'rotating-cube-3d',
    tone: 'pink',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-11-04',
    end: '2026-11-30',
    title: 'Rotating Cube 3D',
    state: 'done',
    kind: 'C++23 그래픽스 예제',
    summary:
      '회전하는 정육면체 하나를 Metal, Vulkan, Direct3D 12로 각각 그려 세 API를 비교한 프로젝트입니다. API와 관계없는 계산은 공통 코어에, 나머지는 API별 백엔드에 두었습니다.',
    tags: ['#Cpp23', '#Metal', '#Vulkan', '#Direct3D12', '#ABI'],
    github: 'https://github.com/pargame/rotating-cube-3d',
    image: {
      src: '/images/projects/rotating-cube-3d/metal-run.png',
      alt: 'Rotating Cube 3D macOS Metal 백엔드 실행 창',
      fit: 'fill',
    },
  },
  {
    slug: 'pocopia',
    tone: 'green',
    docs: [{ path: 'overview', type: '기술 개발기' }],
    start: '2026-07-01',
    end: '2026-11-25',
    title: '포코피아 (Pokopia)',
    state: 'done',
    kind: '웹 서비스, 운영 중',
    summary:
      '스위치2 게임 「포코피아」의 클라우드섬 접속 코드를 회원가입 없이 공유하는 비공식 웹 서비스입니다. 맥북에서 운영하던 Flask 서버를 API를 유지한 채 Cloudflare Workers와 KV로 이전했습니다.',
    tags: ['#CloudflareWorkers', '#KV', '#Flask', '#i18n', '#pokoclouds'],
    github: 'https://github.com/pargame/pocopia',
    live: 'https://pokoclouds.com',
    image: {
      src: '/images/projects/pocopia/live-top.png',
      alt: 'pokoclouds.com 실제 운영 화면 상단',
    },
  },
  {
    slug: 'work-automation',
    tone: 'yellow',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-12-07',
    end: '2026-12-30',
    title: '사내 업무 자동화 플랫폼',
    state: 'done',
    kind: '사내 시스템, 운영 중',
    summary:
      '직원 10명 미만 제조·판매 회사의 근태, 결재, 회계, 영업, 자료 관리를 하나로 모은 사내 시스템입니다. Cloudflare Worker 하나가 AI 앱, 채팅 업무봇, 통합 웹에 같은 도구를 제공합니다.',
    tags: ['#MCP', '#LLMAgent', '#CloudflareWorkers', '#GoogleWorkspace', '#AccessControl'],
    github: null,
    image: {
      src: '/images/projects/work-automation/web-board.webp',
      alt: '사내 업무 자동화 플랫폼 통합 웹 화면',
    },
  },
  {
    slug: 'company-search',
    tone: 'green',
    docs: [{ path: 'indexing', type: '색인 구축기' }, { path: 'search-quality', type: '검색 품질 개선기' }],
    start: '2026-12-11',
    end: '2026-12-30',
    title: '사내 자료 검색',
    state: 'done',
    kind: '사내 시스템, 운영 중',
    summary:
      '회사 공유 드라이브의 문서, 사진, 영상 1만 5천여 개를 이름뿐 아니라 내용으로도 찾는 사내 검색 시스템입니다. 업무봇, AI 앱, 통합 웹이 같은 색인을 쓰며, 요청자가 볼 수 있는 자료만 보여 줍니다.',
    tags: ['#CloudflareD1', '#SQLiteFTS5', '#LLMAgent', '#GoogleDrive', '#SearchRanking'],
    github: null,
    image: {
      src: '/images/projects/company-search/library-search.webp',
      alt: '통합 웹 자료함의 검색 결과 화면',
    },
  },
  {
    slug: 'safety-storefront',
    tone: 'orange',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-12-09',
    end: '2026-12-30',
    title: '산업 안전 장비 자사몰',
    state: 'done',
    kind: '웹 서비스, 운영 중',
    summary:
      '산업 안전 장비를 파는 B2B 회사의 웹사이트를 호스팅형 쇼핑몰에서 Astro 자사몰로 옮긴 프로젝트입니다. 고객이 업종, 면적, 위험을 고르면 3D 현장과 추천 장비, 예시 견적이 나옵니다.',
    tags: ['#Astro', '#CloudflareWorkers', '#ThreeJS', '#Blender', '#DesignTokens'],
    github: null,
    image: {
      src: '/images/projects/safety-storefront/diagnosis-hazard.webp',
      alt: '현장 진단 시뮬레이터 위험 선택 단계의 3D 건설 현장 화면',
    },
  },
  {
    slug: 'lte-cctv-control',
    tone: 'blue',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-12-17',
    end: '2026-12-30',
    title: 'LTE 현장 CCTV 통합관제',
    state: 'active',
    kind: '영상 관제 플랫폼, 시범 단계',
    summary:
      'LTE로 연결된 현장 카메라의 출고, 소유 등록, 실시간 관제, 알림을 맡는 관제 솔루션입니다. 동료가 만든 저장소 4개를 하나로 합치고, 카메라 접속 유형 여섯 가지를 함께 받는 구조로 다시 설계했습니다.',
    tags: ['#TypeScript', '#WebRTC', '#MediaMTX', '#ONVIF', '#GB28181', '#MCP'],
    github: null,
    image: {
      src: '/images/projects/lte-cctv-control/console-devices.webp',
      alt: '관제 콘솔 기기 목록 화면',
    },
  },
  {
    slug: 'unified-editor',
    tone: 'green',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-12-14',
    end: '2026-12-30',
    title: '통합 파일 에디터',
    state: 'done',
    kind: 'Windows 앱',
    summary:
      '동영상, 사진, 문서, 표, 3D 모델을 한 창의 탭으로 여는 Windows 편집기입니다. 문서, 표, 사진은 그 자리에서 고쳐 저장할 수 있고, 사람과 AI가 같은 편집 기능을 씁니다.',
    tags: ['#CSharp', '#WPF', '#MCP', '#WebView2', '#PluginArchitecture'],
    github: null,
    image: {
      src: '/images/projects/unified-editor/model-viewer.webp',
      alt: '통합 파일 에디터에서 예제 STEP 조립품을 분해해 보는 화면',
    },
  },
  {
    slug: 'docview',
    tone: 'pink',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-12-12',
    end: '2026-12-23',
    title: '독뷰 (DocView)',
    state: 'done',
    kind: '개발 도구, 사용 중',
    summary:
      '저장소 문서를 JSON 트리 하나로 관리하는 도구입니다. 사람은 블록을 눌러 들어가는 HTML로 보고, AI는 필요한 블록만 텍스트로 읽습니다.',
    tags: ['#DeveloperTools', '#NodeJS', '#AIAgent', '#Documentation'],
    github: null,
    live: '/demos/docview/docview.html',
    image: {
      src: '/images/projects/docview/first-screen.webp',
      alt: '독뷰 데모 첫 화면의 블록 트리와 설명 패널',
    },
  },
  {
    slug: 'nungengine',
    tone: 'orange',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-11-30',
    end: '2026-12-05',
    title: 'NungEngine (눙 엔진)',
    state: 'active',
    kind: 'C++20 게임 엔진',
    summary:
      '여러 명이 겨루는 아케이드 액션을 데디케이티드 서버로 운영하기 위한 C++20 3D 게임 엔진입니다. 고정 틱 시뮬레이션과 게임 규칙 데이터의 분리를 먼저 만들고 있습니다.',
    tags: ['#Cpp20', '#ThinRHI', '#DeterministicSim', '#DedicatedServer', '#SSOT'],
    github: 'https://github.com/pargame/NungEngine',
    image: {
      src: '/images/projects/nungengine/arena-attack.png',
      alt: 'NungEngine 아레나 공격 판정 실행 화면',
      fit: 'fill',
    },
  },
  {
    slug: 'waxppu-dungeon',
    tone: 'yellow',
    docs: [{ path: 'gdd', type: '기획서' }, { path: 'portfolio', type: '포트폴리오 / 기술 개발기' }],
    start: '2026-11-24',
    end: '2026-11-30',
    title: '왁뿌던전 탈출 (WaxPpuLab)',
    state: 'active',
    kind: '언리얼 엔진 5.9 게임, 프로토타입',
    summary:
      '왁스 껍질을 두른 몬스터를 맨손으로 부수며 던전을 탈출하는 3D 물리 파괴 디펜스입니다. 언리얼의 Chaos 물리로 때린 부위가 실제로 깨져 떨어지며, 현재는 전투 프로토타입 단계입니다.',
    tags: ['#UE5_9', '#ChaosDestruction', '#ACharacter', '#MetaSound', '#DataAsset'],
    github: 'https://github.com/pargame/WaxPpuLab',
    image: {
      src: '/images/projects/waxppu-dungeon/03-waxball-shatter-core.png',
      alt: 'WaxPpuLab 왁스볼 파괴 후 내부 코어가 노출된 PIE 실행 화면',
      fit: 'fill',
    },
  },
  {
    slug: 'video-lab',
    tone: 'pink',
    docs: [{ path: 'portfolio', type: '기술 개발기' }],
    start: '2026-11-30',
    end: '2026-11-30',
    title: 'video-lab',
    state: 'active',
    kind: 'Python 영상 렌더링',
    summary:
      '영상 편집 도구 없이 Python 스크립트만으로 해설 영상을 만드는 실험 저장소입니다. 반가산기의 동작과 원자에서 칩까지 이어지는 줌을 1080p 영상으로 만들었습니다.',
    tags: ['#Python', '#FFmpeg', '#ProceduralVideo', '#HardwareViz'],
    github: null,
    image: {
      src: '/images/projects/video-lab/transistor-zoom-die.webp',
      alt: '코드로 그린 칩 전체 구조와 CPU 코어, GPU, 캐시 이름표',
      fit: 'fill',
    },
  },
  {
    slug: 'nung-lang',
    tone: 'purple',
    coverText: '눙',
    docs: [{ path: 'spec', type: '언어 명세' }],
    start: '2026-11-04',
    end: '2026-11-18',
    title: 'nung_lang (눙 언어)',
    state: 'design',
    kind: '프로그래밍 언어',
    summary:
      '언어가 막을 수 있는 문제는 모두 막고 초고속 실행을 지향하는 프로그래밍 언어를 설계하는 프로젝트입니다. 문법과 컴파일러를 만들기 전에 언어의 규칙을 먼저 정하고 있습니다.',
    tags: ['#LanguageDesign', '#AbstractMachine', '#TypeSystem', '#StaticSafety'],
    github: null,
  },
  {
    slug: 'biz-agent-sim',
    tone: 'orange',
    coverText: '19인',
    docs: [{ path: 'architecture', type: '아키텍처 명세' }],
    start: '2026-10-19',
    end: '2026-10-23',
    title: 'BizAgentSim',
    state: 'design',
    kind: '시뮬레이션',
    summary:
      '사업장의 업무를 맡길 AI 에이전트를 실제로 투입하기 전에 가상 매장에서 시험하는 시뮬레이션 플랫폼의 설계입니다. 아직 구현하지 않은 설계 단계입니다.',
    tags: ['#AIAgents', '#DES', '#MultiAgent', '#LeastPrivilege'],
    github: null,
  },
];

export const period = (project: ProjectItem) => {
  const [sy, sm, sd] = project.start.split('-');
  const [ey, em, ed] = project.end.split('-');
  const start = `${sy}. ${Number(sm)}. ${Number(sd)}`;
  if (project.start === project.end) return start;
  return sy === ey ? `${start} – ${Number(em)}. ${Number(ed)}` : `${start} – ${ey}. ${Number(em)}. ${Number(ed)}`;
};

export const isCompleted = (project: ProjectItem) => project.state === 'done';

export const stateLabel = { done: '완료', active: '진행 중', design: '설계 단계' };
