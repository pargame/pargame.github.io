// 프로젝트 목록(/projects)과 홈 대표 프로젝트 캐러셀이 함께 쓰는 프로젝트 메타데이터.

export interface ProjectItem {
  slug: string;
  title: string;
  status: string;
  scale: 'xl' | 'lg' | 'md';
  scaleLabel: string;
  accent: string;
  summary: string;
  tags: string[];
  github: string | null;
  live?: string | null;
  image?: {
    src: string;
    alt: string;
    caption?: string;
    fit?: 'cover' | 'contain';
  };
  start: string;
  end: string;
}

export const projects: ProjectItem[] = [
  {
    slug: 'fungal-space-conquest',
    start: '2026-11-19',
    end: '2026-11-26',
    title: '곰팡이 우주 정복 대작전',
    status: 'COMPLETED · UE 5.9 (macOS / Windows)',
    scale: 'xl',
    scaleLabel: 'FLAGSHIP · GAME CLIENT',
    accent: 'var(--success)',
    summary:
      '무중력 6-DoF 환경에서 <strong>포식자 6마리 처치 &amp; 미네랄 200개 타임어택</strong>을 구현한 UE 5.9 C++ 게임 클라이언트입니다. TickGroup 실행 순서 고정, UInterface 기반 0-Tick 능력 객체, 공격 티켓 · 포위 링 AI, 1,150 소행성 2-Tier 물리 스트리밍, M4 16GB 통합 메모리 실측 최적화를 기획서와 기술 개발기로 정리했습니다.',
    tags: ['#UE5_9', '#AttackTicketAI', '#ZeroTickAbilityOOP', '#TwoTierChaosPhysics', '#M4_16GB'],
    github: 'https://github.com/pargame/FungalSpaceConquest',
    image: {
      src: '/images/projects/fungal-space-conquest/blog-pie-idle.png',
      alt: 'UE 5.9 Lvl_Main 우주 공간에서 부유 중인 곰팡이 우주 정복 대작전 PIE 뷰포트',
      caption: 'UE 5.9 PIE · Lvl_Main + BP_SpaceDrifterPawn',
    },
  },
  {
    slug: 'whynode',
    start: '2026-10-23',
    end: '2026-11-25',
    title: 'WhyNode (와이노드)',
    status: 'COMPLETED · macOS NATIVE APP',
    scale: 'lg',
    scaleLabel: 'MAJOR · NATIVE APP',
    accent: '#f59e0b',
    summary:
      '소크라테스식 재귀 질문을 무한 캔버스 위 지식 트리로 확장하는 macOS 네이티브 SwiftUI 앱입니다. 토큰 예산 절감, 포스 디렉티드 레이아웃 안정화, 렌더링 갱신 범위 분리와 스키마 마이그레이션을 다룹니다.',
    tags: ['#SwiftUI', '#macOS', '#Canvas', '#ForceDirectedGraph'],
    github: 'https://github.com/pargame/whynode',
    image: {
      src: '/images/projects/whynode/00-map-overview.png',
      alt: 'WhyNode 무한 캔버스 위 지식 트리 전체 화면',
      caption: 'macOS SwiftUI · Infinite Knowledge Map',
    },
  },
  {
    slug: 'semantic-rhi-cube',
    start: '2026-11-29',
    end: '2026-11-29',
    title: 'Semantic RHI Cube',
    status: 'COMPLETED · C++23 · Thin RHI',
    scale: 'lg',
    scaleLabel: 'MAJOR · GRAPHICS LAB',
    accent: '#a78bfa',
    summary:
      '0~9단계 렌더링 의미론을 Metal · Vulkan · Direct3D 12 위의 얇은 크로스플랫폼 RHI로 추상화하고, 단일 2-Pass 렌더러와 실시간 대조 UI로 검증한 인터랙티브 실험실입니다.',
    tags: ['#Cpp23', '#ThinRHI', '#Metal', '#Vulkan', '#Direct3D12'],
    github: 'https://github.com/pargame/semantic-rhi-cube',
    image: {
      src: '/images/projects/semantic-rhi-cube/stage0-live-default.png',
      alt: 'Semantic RHI Cube Stage 0 실행 환경 패널과 PBR 큐브 실행 화면',
      caption: 'Metal 3 · 0–9 Stage Live Contrast + Frame Barrier Log',
    },
  },
  {
    slug: 'rotating-cube-3d',
    start: '2026-11-04',
    end: '2026-11-30',
    title: 'Rotating Cube 3D',
    status: 'COMPLETED · C++23 · 3-API',
    scale: 'lg',
    scaleLabel: 'FOCUSED · BASELINE',
    accent: '#22d3ee',
    summary:
      'API 비종속 의미론 코어(1~4단계 + 208B ABI) 하나 위에 Metal · Vulkan · Direct3D 12 순수 네이티브 백엔드 3종을 1:1로 대조 구현한 기준선 프로젝트입니다.',
    tags: ['#Cpp23', '#Metal', '#Vulkan', '#Direct3D12', '#ABI'],
    github: 'https://github.com/pargame/rotating-cube-3d',
    image: {
      src: '/images/projects/rotating-cube-3d/metal-run.png',
      alt: 'Rotating Cube 3D macOS Metal 백엔드 실행 창',
      caption: 'macOS Native · Metal · Vulkan · DX12 Baseline',
      fit: 'contain',
    },
  },
  {
    slug: 'pocopia',
    start: '2026-07-01',
    end: '2026-11-25',
    title: '포코피아 (Pokopia)',
    status: 'COMPLETED · LIVE SERVICE',
    scale: 'lg',
    scaleLabel: 'FOCUSED · WEB SERVICE',
    accent: '#10b981',
    summary:
      '스위치2 게임 「포코피아」 클라우드섬 실시간 공유 웹 플랫폼. Flask 자체 호스팅(v1)에서 Cloudflare Workers + KV 서버리스(v2)로 무중단 이전해 운영 중입니다.',
    tags: ['#CloudflareWorkers', '#KV', '#Flask', '#i18n', '#pokoclouds'],
    github: 'https://github.com/pargame/pocopia',
    live: 'https://pokoclouds.com',
    image: {
      src: '/images/projects/pocopia/live-top.png',
      alt: 'pokoclouds.com 실제 운영 화면 상단',
      caption: 'pokoclouds.com · Cloudflare Workers + KV Live',
    },
  },
  {
    slug: 'work-automation',
    start: '2026-12-07',
    end: '2026-12-24',
    title: '사내 업무 자동화 플랫폼',
    status: 'COMPLETED · LIVE IN-HOUSE',
    scale: 'lg',
    scaleLabel: 'MAJOR · AI AUTOMATION',
    accent: '#10b981',
    summary:
      '직원 10명 미만 제조·판매 회사의 근태 · 결재 · 회계 · 영업 · 자료 관리를 하나로 묶은 사내 업무 자동화 플랫폼입니다. 단일 Cloudflare Worker가 MCP 서버 · 채팅 업무봇 · 통합 웹에 같은 도구 계층(97개)을 제공하고, 권한 시트의 행 단위로 기능을 열며, 자사몰 문의 자동 등록과 업무봇 검수 체계를 갖췄습니다.',
    tags: ['#MCP', '#LLMAgent', '#CloudflareWorkers', '#GoogleWorkspace', '#AccessControl'],
    github: null,
    image: {
      src: '/images/projects/work-automation/web-board.webp',
      alt: '사내 업무 자동화 플랫폼 통합 웹 화면',
      caption: 'Cloudflare Workers · MCP · Google Workspace',
    },
  },
  {
    slug: 'safety-storefront',
    start: '2026-12-09',
    end: '2026-12-24',
    title: '산업 안전 장비 자사몰',
    status: 'COMPLETED · LIVE',
    scale: 'lg',
    scaleLabel: 'MAJOR · WEB SERVICE',
    accent: '#fb923c',
    summary:
      '호스팅형 쇼핑몰을 Cloudflare Workers 위의 Astro SSR 자사몰로 옮기고, 업종 · 면적 · 위험을 고르면 시드 기반 3D 현장과 예시 견적이 나오는 현장 진단 시뮬레이터를 만들었습니다. 장비는 제품 특징을 기준으로 추천하고, 견적 금액은 서버가 다시 계산해 사내 문의보드에 등록하며, 3D 배치는 6,484개 조합의 불변식으로 검사합니다.',
    tags: ['#Astro', '#CloudflareWorkers', '#ThreeJS', '#Blender', '#DesignTokens'],
    github: null,
    image: {
      src: '/images/projects/safety-storefront/diagnosis-hazard.webp',
      alt: '현장 진단 시뮬레이터 위험 선택 단계의 3D 건설 현장 화면',
      caption: 'Astro SSR · Three.js · Seeded 3D Site Layout',
    },
  },
  {
    slug: 'lte-cctv-control',
    start: '2026-12-17',
    end: '2026-12-23',
    title: 'LTE 현장 CCTV 통합관제',
    status: 'IN PROGRESS · PILOT',
    scale: 'lg',
    scaleLabel: 'MAJOR · VIDEO PLATFORM',
    accent: '#38bdf8',
    summary:
      '동료가 만든 저장소 4개를 하나로 통합하고 다시 설계한 LTE 현장 카메라 관제 솔루션입니다. 출고 → QR 소유 등록 → WebRTC 관제 → 알림을 한 흐름으로 잇고, 권한 판정 단일 표 · 접근 세대 기반 즉시 회수 · 기종 Trait 데이터화 · 고정 IP · 현장 VPN · GB28181 · RTMP를 함께 받는 연결 구조를 다룹니다.',
    tags: ['#TypeScript', '#WebRTC', '#MediaMTX', '#ONVIF', '#GB28181', '#MCP'],
    github: null,
    image: {
      src: '/images/projects/lte-cctv-control/console-devices.webp',
      alt: '관제 콘솔 기기 목록 화면',
      caption: 'Node 24 · MediaMTX · WebRTC · Device Traits',
    },
  },
  {
    slug: 'unified-editor',
    start: '2026-12-14',
    end: '2026-12-23',
    title: '통합 파일 에디터',
    status: 'COMPLETED · WINDOWS APP',
    scale: 'lg',
    scaleLabel: 'MAJOR · NATIVE APP',
    accent: '#818cf8',
    summary:
      '동영상, 사진, 문서, 표, 3D 모델을 한 창의 탭으로 열어 보고 문서 · 표 · 사진은 그 자리에서 편집해 저장하는 Windows 데스크톱 편집기입니다. 형식별 처리 엔진은 폴더 단위 플러그인으로 분리했습니다. 저장과 이탈 확인은 단일 흐름으로 통합했고, 사용자 화면과 AI 도구(MCP)가 동일한 편집 단계를 호출합니다.',
    tags: ['#CSharp', '#WPF', '#MCP', '#WebView2', '#PluginArchitecture'],
    github: null,
    image: {
      src: '/images/projects/unified-editor/model-viewer.webp',
      alt: '통합 파일 에디터에서 예제 STEP 조립품을 분해해 보는 화면',
      caption: '.NET 10 · WPF · Format Engine Plugins',
    },
  },
  {
    slug: 'docview',
    start: '2026-12-12',
    end: '2026-12-23',
    title: '독뷰 (DocView)',
    status: 'COMPLETED · IN USE',
    scale: 'md',
    scaleLabel: 'FOCUSED · DEV TOOL',
    accent: '#8fb0f5',
    summary:
      '저장소 문서를 단일 JSON 트리로 관리해 사람에게는 드릴다운 HTML을, AI에게는 필요한 블록만 추출한 텍스트를 제공하는 도구입니다. 데이터와 화면 템플릿의 분리, 빌드 단계의 근거 검증, 코드에 없는 사실을 보존하는 record를 다룹니다.',
    tags: ['#DeveloperTools', '#NodeJS', '#AIAgent', '#Documentation'],
    github: null,
    live: '/demos/docview/docview.html',
    image: {
      src: '/images/projects/docview/first-screen.webp',
      alt: '독뷰 데모 첫 화면의 블록 트리와 설명 패널',
      caption: 'Node.js · JSON Tree · Drill-down HTML',
    },
  },
  {
    slug: 'nungengine',
    start: '2026-11-30',
    end: '2026-12-05',
    title: 'NungEngine (눙 엔진)',
    status: 'IN PROGRESS · C++20 · Metal RHI',
    scale: 'lg',
    scaleLabel: 'MAJOR · GAME ENGINE',
    accent: '#f43f5e',
    summary:
      '자체 크로스플랫폼 RHI 위에 구축하는 데디케이티드 서버 지향 3D 액션 게임 엔진입니다. 고정 틱 순수 시뮬레이션, 저장·복원 해시 검증, 2단계 공정 판정, JSON 규칙 SSOT를 확립하고 있습니다.',
    tags: ['#Cpp20', '#ThinRHI', '#DeterministicSim', '#DedicatedServer', '#SSOT'],
    github: 'https://github.com/pargame/NungEngine',
    image: {
      src: '/images/projects/nungengine/arena-attack.png',
      alt: 'NungEngine 아레나 공격 판정 실행 화면',
      caption: 'C++20 · Deterministic Fixed-Tick Arena + Metal Thin RHI',
    },
  },
  {
    slug: 'waxppu-dungeon',
    start: '2026-11-24',
    end: '2026-11-30',
    title: '왁뿌던전 탈출 (WaxPpuLab)',
    status: 'PROTOTYPING · UE 5.9',
    scale: 'lg',
    scaleLabel: 'MAJOR · UE PROTOTYPE',
    accent: '#ff5e9c',
    summary:
      'Chaos 물리 솔버와 ACharacter를 적극 활용하는 3D 물리 파괴 웨이브 디펜스입니다. 누적 강도 파괴, 7상태 코어 생애주기·경험치 구체 흡수, 하이브리드 ASMR 오디오와 DataAsset 전면 이관을 구현했습니다.',
    tags: ['#UE5_9', '#ChaosDestruction', '#ACharacter', '#MetaSound', '#DataAsset'],
    github: 'https://github.com/pargame/WaxPpuLab',
    image: {
      src: '/images/projects/waxppu-dungeon/03-waxball-shatter-core.png',
      alt: 'WaxPpuLab 왁스볼 파괴 후 내부 코어가 노출된 PIE 실행 화면',
      caption: 'UE 5.9 PIE · Chaos Destruction + Core Lifecycle',
    },
  },
  {
    slug: 'video-lab',
    start: '2026-11-30',
    end: '2026-11-30',
    title: 'video-lab',
    status: 'IN PROGRESS · PYTHON · FFMPEG',
    scale: 'md',
    scaleLabel: 'EXPERIMENT · VISUALIZATION',
    accent: '#38bdf8',
    summary:
      '반가산기 신호 전파, 칩 계층 줌아웃, 트랜지스터 단면 연속 줌을 시간 함수 기반 순수 Python 래스터화와 FFmpeg 파이프로 생성하는 코드 영상 실험실입니다.',
    tags: ['#Python', '#FFmpeg', '#ProceduralVideo', '#HardwareViz'],
    github: 'https://github.com/pargame/video-lab',
  },
  {
    slug: 'nung-lang',
    start: '2026-11-04',
    end: '2026-11-18',
    title: 'nung_lang (눙 언어)',
    status: 'DESIGN · LANGUAGE',
    scale: 'md',
    scaleLabel: 'DESIGN · SPEC',
    accent: '#c084fc',
    summary:
      '언어가 막을 수 있는 오류를 컴파일 시점에 차단하고 초고속 실행을 지향하는 자체 프로그래밍 언어 및 추상 머신 설계 프로젝트입니다. 4개 장 명세(값·스코프·참조 카운트 메모리·구조적 동시성)를 정리했습니다.',
    tags: ['#LanguageDesign', '#AbstractMachine', '#TypeSystem', '#StaticSafety'],
    github: null,
  },
  {
    slug: 'biz-agent-sim',
    start: '2026-10-19',
    end: '2026-10-23',
    title: 'BizAgentSim',
    status: 'DESIGN · SIMULATION',
    scale: 'md',
    scaleLabel: 'DESIGN · ARCHITECTURE',
    accent: '#6366f1',
    summary:
      '비즈니스 업무 자동화 AI 에이전트를 가상 사업장에서 사전 검증하는 이산 사건 시뮬레이션(DES) 테스트베드 설계입니다. 19인 역할 모델, 최소 권한 도구 격리, 웨이크업 · 환경 충격 인터럽트 매트릭스를 정의했습니다.',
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

export const isCompleted = (project: ProjectItem) => project.status.startsWith('COMPLETED');
