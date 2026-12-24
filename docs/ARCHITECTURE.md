# pargame.github.io Architecture Specification

개인 엔지니어링 블로그(Pargame's DevLog)의 시스템 구조와 콘텐츠 분류 명세서입니다. 디자인 토큰과 UI 규칙은 `STYLE_SPEC.md`에 있습니다.

---

## 1. 기술 스택 및 원칙

| 구분 | 기술 / 도구 | 역할 |
| :--- | :--- | :--- |
| **코어 프레임워크** | **Astro** | 본문 0KB JS 정적 렌더링. 버전은 `package.json`이 원본입니다. |
| **문서/포스팅** | **MDX** | 마크다운 본문에 Astro 컴포넌트(다이어그램·차트)를 직접 임베딩합니다. |
| **코드 하이라이트** | **Shiki** | 빌드 타임 듀얼 테마 렌더링. 테마는 `astro.config.mjs`가 원본입니다. |
| **배포/호스팅** | **GitHub Pages (Actions)** | `.github/workflows/deploy.yml`로 루트 도메인에 배포합니다. |

---

## 2. 디렉터리 구조 및 책임

```
pargame.github.io/
├── .github/workflows/deploy.yml   # GitHub Pages 배포
├── astro.config.mjs               # 통합·Shiki 설정, 옛 /learn/projects 경로 자동 리다이렉트
├── scripts/
│   ├── check-project-styles.mjs   # 빌드 전: 색 직접 지정·금지한 장식·공용 스타일 재정의·복사 검사, 포스트 MDX 함정 검사
│   └── check-built-posts.mjs      # 빌드된 포스트 본문의 마크다운 렌더링 오류 검사 (빌드 후)
├── public/                        # 정적 이미지, 바로 열어 보는 데모(demos/), 옛 /MyBlog 리다이렉트
├── src/
│   ├── consts.ts                  # 사이트 이름, 상단 메뉴(NAV_ITEMS), GitHub 링크
│   ├── data/
│   │   ├── projects.ts            # 프로젝트 메타데이터 (SSOT, 목록과 홈 공용)
│   │   ├── tracks.json            # 스터디 트랙/토픽 메타데이터 (SSOT)
│   │   └── decks.ts               # 슬라이드 덱 목록 (SSOT)
│   ├── lib/posts.ts               # 포스트 목록 수집·정렬 (frontmatter 기반)
│   ├── layouts/                   # BaseLayout(전역 헤더·푸터·테마), PostLayout, SlideDeckLayout
│   ├── components/
│   │   ├── ThemeInit.astro        # 테마 초기화 (Base·SlideDeck 레이아웃 공용)
│   │   ├── Breadcrumb.astro       # 이동 경로
│   │   ├── Toc.astro              # 옆 목차 (지금 읽는 절 표시)
│   │   ├── Cover.astro            # 목록 칸의 표지 (색 바탕 위 화면 그림이나 큰 글자)
│   │   ├── Hero.astro             # 안쪽 페이지의 머리판 (제목·버튼·화면 그림·소개)
│   │   ├── PostTile.astro         # 포스트 한 칸 (홈·목록 공용)
│   │   ├── brand/                 # 로고와 홈 글자 표식
│   │   ├── home/                  # 홈 전용 부품 (대표 프로젝트, 최근 포스트)
│   │   ├── posts/                 # 포스트 전용 시각 자료 컴포넌트
│   │   ├── charts/                # 여러 글이 함께 쓰는 차트 컴포넌트
│   │   ├── projects/              # 프로젝트 홈·문서 틀(ProjectHub·ProjectDoc), 목록 칸(ProjectTile), 문서 공용 부품
│   │   └── cpp-notes/             # C++ 스터디 노트 단원
│   ├── pages/
│   │   ├── 404.astro              # 없는 페이지, 옛 주소 이동
│   │   ├── index.astro            # 홈 (글자 표식, 대표 프로젝트, 최근 포스트)
│   │   ├── projects/              # 프로젝트 목록·프로젝트 홈·프로젝트 문서
│   │   ├── learn/                 # 스터디 노트 허브와 토픽 페이지
│   │   ├── posts/                 # 독립 포스트 (.mdx) 및 목록
│   │   └── slides/[deck].astro    # 슬라이드 덱 라우트
│   ├── slides/<deck>/             # 덱별 slides.html·script.js·style.css
│   ├── scripts/deck-runtime.js    # 슬라이드 덱 공용 런타임 (SlideDeckLayout이 인라인)
│   └── styles/                    # 토큰(tokens.css)·전역·공용 부품(ui.css)과 페이지 종류별 CSS
├── docs/ARCHITECTURE.md           # 본 문서
└── STYLE_SPEC.md                  # 디자인 지침 (고칠 곳 안내와 규칙)
```

---

## 3. 콘텐츠 분류 체계

상단 메뉴(`src/consts.ts`의 `NAV_ITEMS`)는 **Projects · Study Notes · Posts** 세 섹션이며, 각 콘텐츠는 정확히 한 섹션에만 속합니다.

### 3-1. Projects — 결과물 하나와 거기 딸린 문서

**목록 → 프로젝트 홈 → 프로젝트 문서** 3단 구조입니다.

- **프로젝트 메타데이터** (`src/data/projects.ts`): slug, 상태, 종류, 요약, 태그, 표지(바탕색·대표 이미지·글자), GitHub·라이브 링크, 시작일·종료일, 딸린 문서(`docs`) 배열의 원본입니다. 목록 페이지, 홈, 프로젝트 홈·문서 틀이 함께 읽습니다.
- **프로젝트 목록** (`src/pages/projects/index.astro`): 메타데이터를 읽어 목록 렌더링, 정렬, 격자·리스트 보기 전환을 맡습니다.
- **홈 대표 프로젝트** (`src/components/home/FeaturedProjects.astro`): 상태가 `done`이고 대표 이미지가 있는 프로젝트를 종료일 최신순으로 모아 보여 줍니다. 따로 고를 필요 없이 메타데이터만 고치면 반영됩니다. 옆으로 스크롤하거나 화살표 버튼으로 넘기며, 저절로 넘어가지는 않습니다.
- **프로젝트 홈** (`projects/<slug>/index.astro`): `ProjectHub`에 slug와 소개, 문서별 제목·설명을 넘깁니다. 이동 경로, 상태·기간, 태그, 문서 링크는 메타데이터에서 만들어집니다. 설계 문서가 있으면 개발 기록보다 앞에 둡니다.
- **프로젝트 문서** (`projects/<slug>/<doc>.astro`): 그 프로젝트에 딸린 문서만 둡니다.
  - 설계 문서: 기획서(GDD)·언어/기능 명세·아키텍처 명세
  - 개발 기록: 기술 개발기·포트폴리오·구현 기록 (데브로그)
- 프로젝트 홈 문서 목록에는 **프로젝트 문서만** 넣으며, `/posts`의 포스트는 링크하지 않습니다.
- 문서는 `ProjectDoc`으로 감싸고 제목·목차·핵심 수치와 본문만 씁니다. 모양은 `src/styles/projects/project-doc.css`가 맡습니다.

### 3-2. Study Notes — 학습 기록

**트랙 → 토픽** 2단 구조입니다.

- `/learn` 허브는 `src/data/tracks.json`을 읽어 트랙과 토픽 목록을 그립니다. `ready: true`인 토픽만 `/learn/<track>/<topic>` 링크가 열립니다.
- 토픽 페이지는 `src/pages/learn/<track>/<topic>.astro`에 직접 작성합니다. 슬라이드형 학습 자료는 `src/data/decks.ts`에 등록하고 `src/slides/<deck>/`에 본문을 두면 `/slides/<deck>`으로 생성되며, 토픽 페이지에서 링크합니다.

### 3-3. Posts — 혼자 서는 글

- 프로젝트 문서를 몰라도 처음부터 끝까지 읽히도록 쓴 독립된 글입니다. 여러 프로젝트에 걸친 기록, 도구·워크플로 관찰, 블로그 자체에 대한 글, 그리고 한 프로젝트를 다루더라도 일반 독자를 위해 쓴 글(예: 비개발자용 도입 회고)이 여기에 옵니다. 포스트로 쓸지 프로젝트 문서로 쓸지는 글쓴이가 정하며, 에이전트가 임의로 옮기지 않습니다.
- `src/pages/posts/<slug>.mdx` 한 파일이 한 포스트이며, frontmatter(`layout`, `title`, `description`, `date`, `tags`, `cover`(바탕색 `tone`과 큰 글자 `text`), 선택 `readTime`)를 `src/lib/posts.ts`가 모아 날짜 역순으로 목록과 홈의 최근 포스트(`src/components/home/RecentPosts.astro`, 최신 5개)을 만듭니다.
- 포스트 전용 시각 자료는 `src/components/posts/`에 컴포넌트로 둡니다.

---

## 4. 확장 절차

- **새 프로젝트**: `src/data/projects.ts` 메타데이터 배열에 항목 추가 → `projects/<slug>/index.astro` 홈 작성 → 문서 페이지를 추가하고 메타데이터의 `docs`와 홈 문서 목록에 연결.
- **새 스터디 토픽**: `tracks.json`의 해당 트랙 `topics`에 추가하고, 준비되면 토픽 페이지를 만든 뒤 `ready: true`.
- **새 트랙**: `tracks.json`에 트랙 객체(`id`, `name`, `koreanName`, `description`, `topics`) 추가.
- **새 포스트**: `src/pages/posts/`에 `.mdx` 추가. 목록 반영은 자동입니다.
- **검증**: `npm run build`가 스타일 검사 → Astro 빌드 → 포스트 렌더링 검사를 순서대로 실행합니다.
