# NOSPO

**스포일러 걱정 없이 작품과 등장인물을 정리하는 독서 기록·위키 서비스**

웹툰을 보다가 등장인물이나 관계가 기억나지 않아 검색했는데, 아직 읽지 않은 내용까지 보게 되는 불편함에서 시작한 프로젝트입니다.

NOSPO는 작품별 인물과 관계를 정리하고, 사용자가 읽은 지점을 기록하며 작품 정보를 살펴볼 수 있도록 기획했습니다.

> 삼육대학교 캡스톤 팀 프로젝트  
> 프론트엔드: [현재 저장소](https://github.com/iyeonggyu0/capstone-2026-nospo)  
> 백엔드: [NOSPO_Back](https://github.com/GyoseungKu/NOSPO_Back)  
> 현재 서비스가 배포되어 있으며, 프론트엔드 디자인을 개선하고 있습니다.

## 프로젝트에서 맡은 역할

**PM · 기획 및 문서화 · 프론트엔드 재구성**

- 서비스 기획과 기능 및 화면 흐름 정리
- 프로젝트 문서 작성과 관리
- 기존 프론트엔드 구조와 화면 전반 재구성
- API 연동을 고려한 화면 및 프론트엔드 기능 구성
- AI를 활용한 코드 작성과 개발 과정 관리

백엔드는 다른 팀원이 담당했습니다. 저는 PM으로서 프로젝트의 방향과 요구사항을 정리하고, 이를 바탕으로 프론트엔드를 개선하는 데 집중했습니다.

## 프로젝트 배경

작품을 보다 보면 오랜만에 등장한 인물이나 복잡한 관계가 기억나지 않을 때가 있습니다. 이때 인터넷에서 정보를 찾아보면 필요한 설명뿐 아니라 앞으로의 전개까지 접하기 쉽습니다.

NOSPO는 이러한 경험에서 출발해, 작품과 인물 정보를 정리하면서 사용자가 읽은 지점을 기록할 수 있는 서비스로 기획했습니다.

사용자가 작품을 이해하는 데 필요한 정보를 정리하고 다시 찾아볼 수 있도록 **작품 위키, 인물 정보, 관계도, 읽기 기록**을 중심으로 구성했습니다.

## 주요 기능

### 작품 위키

- 작품을 검색하고 위키 목록과 상세 정보 확인
- 작품에 등장하는 인물과 그룹 정보 조회
- 신규 인물 및 그룹 정보 등록
- 기존 위키 정보 수정과 검수 요청

### 등장인물 관계도

- 작품에 등장하는 인물과 그룹을 관계도로 확인
- 위키에 정리된 정보를 바탕으로 인물 간 관계 탐색

### 읽기 기록

- 작품을 읽은 지점을 기록하고 관리
- 홈과 기록 화면에서 저장한 정보 확인

### 계정 및 사용자 정보

- 회원가입과 로그인
- 카카오 로그인 관련 화면
- 프로필 및 비밀번호 관리
- 사용자별 정보 확인

> 기능은 개발과 디자인 개선에 따라 변경될 수 있습니다.

## 프론트엔드 구성

### 도메인별 기능 분리

인증, 홈, 독서 기록, 위키, 사용자 정보 등 서비스 기능을 `src/features` 아래에서 도메인별로 관리합니다.

각 도메인의 API 요청, 전용 컴포넌트, 훅과 유틸리티를 구분해 기능을 찾고 수정하기 쉽게 구성했습니다.

### 서버 데이터와 클라이언트 상태 관리

서버 데이터 조회와 캐싱에는 **TanStack Query**를 사용합니다. 여러 화면에서 공유하는 클라이언트 상태는 **Zustand**를 사용해 관리합니다.

API 요청에는 공통 Axios 클라이언트를 사용하며, 기능별 API와 쿼리 훅을 통해 화면에서 필요한 데이터를 가져옵니다.

### 라우팅과 모바일 화면

**React Router**로 인증, 홈, 독서 기록, 위키, 마이페이지 등의 화면을 연결했습니다. 페이지 단위 지연 로딩을 사용해 필요한 화면을 불러오도록 구성했습니다.

모바일 사용 환경을 중심으로 화면을 구성했으며, 데스크톱에서는 중앙에 모바일 프리뷰 형태로 표시합니다.

### 코드 품질 관리

**Vitest**, **ESLint**, **Prettier**를 사용해 테스트, 코드 검사와 포맷을 관리합니다. GitHub Actions를 통해 PR과 `main` 브랜치 변경 시 코드 품질 검사를 수행합니다.

## 기술 스택

- **프레임워크**: React, Vite
- **언어**: JavaScript
- **스타일**: Tailwind CSS
- **라우팅**: React Router
- **서버 상태**: TanStack Query
- **클라이언트 상태**: Zustand
- **HTTP 통신**: Axios
- **관계도**: React Flow, D3 Force
- **테스트**: Vitest
- **코드 품질**: ESLint, Prettier
- **협업 및 배포**: GitHub Actions, Vercel

## 프로젝트 구조

```text
src/
├── assets/              # 이미지, 아이콘 등 정적 자원
├── components/          # 공통 UI와 레이아웃
├── constants/           # 라우트 등 공통 상수
├── features/            # 도메인별 기능
│   ├── auth/            # 로그인 및 회원가입
│   ├── home/            # 홈
│   ├── my/              # 사용자 정보
│   ├── reading/         # 읽기 기록
│   └── wiki/            # 작품 위키와 관계도
├── hooks/               # 공통 훅
├── lib/                 # API 및 쿼리 클라이언트
├── pages/               # 라우트별 페이지
├── routes/              # 라우터 설정
├── App.jsx
└── main.jsx
```

## 로컬 실행

### 1. 저장소 클론

```bash
git clone https://github.com/iyeonggyu0/capstone-2026-nospo.git
cd capstone-2026-nospo
```

### 2. 패키지 설치

```bash
npm install
```

### 3. 환경 변수 설정

`.env.example`을 복사해 `.env.local`을 생성합니다.

```bash
cp .env.example .env.local
```

개발 및 배포 환경에 맞게 백엔드 주소를 설정합니다.

```dotenv
# 개발 서버의 API 프록시 대상
VITE_API_DEVELOPMENT_URL=http://localhost:8080

# 프로덕션 API 주소
VITE_API_PRODUCTION_URL=https://api.example.com

# API 요청 제한 시간
VITE_API_TIMEOUT=100000
```

### 4. 개발 서버 실행

```bash
npm run dev
```

개발 모드에서 인증 API는 테스트 데이터를 사용합니다. 가입 정보는 브라우저 메모리에 저장되며 새로고침하면 초기화됩니다.

실제 API 연동 기능을 확인하려면 백엔드 서버와 해당 환경 설정이 필요합니다.

## 주요 명령어

```bash
# 개발 서버 실행
npm run dev

# 테스트
npm test

# 린트 검사
npm run lint

# 포맷 검사
npm run format:check

# 프로덕션 빌드
npm run build
```

## 관련 문서

- [프론트엔드 아키텍처](docs/architecture.md)
- [화면별 라우트 구조](docs/routes.md)
- [개발 품질 및 Git 워크플로](docs/development-workflow.md)

---

# Frontend Architecture Guide

## 문서 안내

- [에이전트 작업 지침](AGENTS.md)
- [아키텍처 상세](docs/architecture.md)
- [개발 품질 및 Git 워크플로 상세](docs/development-workflow.md)
- [피그마 화면 기반 라우트 구조](docs/routes.md)

## 기술 스택

`npm run dev`로 실행하면 인증 API가 테스트 데이터를 사용한다. 가입 정보는 브라우저 메모리에만 남고 새로고침하면 사라진다. 프로덕션 빌드는 실제 인증 API를 사용하며, 실제 이메일 인증 링크는 프론트의 `/auth/signup/verify?token=...`으로 연결되어야 한다.

- React, JavaScript (`.js`, `.jsx`), Vite
- Tailwind CSS, React Router
- TanStack Query, Zustand, Axios

### 설치된 주요 패키지

- `react-router-dom`: 페이지 라우팅과 lazy loading
- `@tanstack/react-query`: 서버 데이터 조회·캐싱
- `zustand`: 공유 클라이언트 상태
- `axios`: 공통 API 클라이언트
- `tailwindcss`, `@tailwindcss/vite`: Tailwind CSS v4와 Vite 연동

## 폴더 구조

```text
src/
├─ components/              # 여러 기능에서 공유하는 UI
│  └─ layout/               # RootLayout, PageHeader, BottomNavigation
├─ constants/               # routes.js 등 상수
├─ features/                # 도메인별 기능
│  └─ {domain}/
│     ├─ api/               # API 요청 함수
│     ├─ components/        # 기능 전용 UI
│     ├─ hooks/             # Query, Mutation, 화면 제어 훅
│     ├─ utils.js           # 기능 전용 순수 함수
│     └─ index.js           # 외부 공개 API
├─ hooks/                   # 공통 훅
├─ lib/                     # api-client, query-client
├─ pages/                   # 라우트 연결과 feature 조합
├─ routes/                  # 도메인별 라우트 정의
└─ index.css                # 디자인 토큰 및 전역 스타일
```

## 아키텍처 규칙

- 모든 화면은 `RootLayout` 안에서 렌더링한다. `480px` 이하는 전체 모바일 뷰포트(`w-full`, `min-h-dvh`)를 사용하고, 그 이상은 최대 `390px`, 최소 높이 `844px`의 중앙 iPhone 프리뷰를 사용한다.
- `src/pages`는 라우트 파라미터, feature 조합, 페이지 단위 이동만 담당한다. API 요청, 재사용 UI, 복잡한 상태, 비즈니스 로직은 작성하지 않는다.
- 도메인 구현은 `src/features/{domain}`에 둔다. feature 외부에서는 반드시 해당 feature의 `index.js`만 import하며, 내부 파일을 직접 import하지 않는다.
- 두 개 이상의 feature에서 쓰는 코드는 `components`, `hooks`, `lib`, `constants`로 이동한다. 공통 레이어는 feature를 import하지 않는다.
- URL 문자열은 `src/constants/routes.js`에서 한 번만 정의하고, `src/routes`에서는 lazy loading을 적용한다.

## 공통 레이아웃 · 헤더 · 푸터

`RootLayout`은 모든 라우트를 `MainLayout`으로 감싼다. `MainLayout` 안에서는 헤더와 페이지 콘텐츠가 함께 스크롤되고, 푸터는 모바일 프레임의 하단에 고정된다. 데스크톱에서는 프레임 바깥 배경과 구분된 중앙 모바일 프리뷰로 표시된다.

### 헤더 설정

기본 화면 헤더 설정은 `src/components/layout/MainLayout.jsx`의 `getHeaderProps(pathname)`에서 관리한다. 새 주요 화면을 추가할 때는 여기에서 제목과 오른쪽 영역을 지정한다.

```jsx
if (pathname === ROUTES.EXAMPLE) {
  return {
    title: '예시',
    rightContent: <button type="button">저장</button>,
  }
}
```

`Header`는 아래 props를 지원한다. 페이지별로 별도 레이아웃이 필요한 경우에만 직접 import해 사용한다.

| Prop             | 용도                                        |
| ---------------- | ------------------------------------------- |
| `variant`        | `main`(기본), `back`, `context` 헤더 형태   |
| `title`          | 화면 메인 제목. 없으면 NOSPO 로고를 표시    |
| `subtitle`       | 제목 아래 보조 설명                         |
| `showBackButton` | `true`면 뒤로가기 아이콘 표시               |
| `onBack`         | 뒤로가기 버튼 동작                          |
| `rightContent`   | 날짜, 버튼 등 오른쪽 영역에 넣을 React 노드 |

현재 주요 화면의 기본값은 홈(제목 `홈` + 오늘 날짜), 위키(제목 `위키` + `신규 도서 추가`), 기록(제목 `기록` + `공유하기`), MY(제목 `MY`)다.

### 푸터 설정

`src/components/layout/BottomNavigation.jsx`의 `navigationItems`가 푸터의 항목과 이동 경로를 관리한다. 각 항목의 `to`에는 `ROUTES` 상수를 사용하고, `isActive`로 현재 경로의 강조 상태를 정의한다. 현재 활성 항목에는 진한 아이콘·텍스트와 `aria-current="page"`가 적용된다.

```jsx
{
  label: '예시',
  to: ROUTES.EXAMPLE,
  icon: exampleIcon,
  isActive: (path) => path.startsWith(ROUTES.EXAMPLE),
}
```

새 탭 화면을 추가할 때는 `src/constants/routes.js`에 경로를 선언하고, `src/routes/router.jsx`에 페이지를 연결한 뒤 푸터 항목을 추가한다. 위키 탭의 목적지는 검색 화면이 아닌 `/wiki` 도서 목록 화면이며, 검색은 `/wiki/search/:searchType`에서 별도로 처리한다.

## 서버 상태와 전역 상태

```text
API 호출 함수 → TanStack Query hook → 화면 컴포넌트
```

- HTTP 요청은 feature의 `api/`에 두고 공통 `apiClient`만 사용한다.
- 서버 데이터 조회·캐싱은 TanStack Query를 사용하며 Zustand에 중복 저장하지 않는다.
- Zustand는 로그인 UI, 필터, 모달처럼 여러 화면에서 공유하는 클라이언트 상태에만 사용한다.
- Mutation은 기본적으로 자동 재시도하지 않는다.

## 라우트 구조

피그마의 `화면 이동` 흐름을 기준으로 인증, 홈, 위키 검색·추가·상세·관계도·등록, 검수, 마이 화면의 초기 라우트를 구성했다. URL과 페이지의 전체 매핑은 [docs/routes.md](docs/routes.md)를 확인한다.

```text
/                           온보딩
/home                       홈
/reading                    읽기 기록
/auth/login                 로그인
/auth/signup                회원가입
/wiki                       위키 도서 목록
/wiki/search/:searchType    이름·저자·ISBN 검색
/wiki/add/empty             검색 결과에 위키가 없음
/wiki/add/page              위키 내용 개요·읽은 지점
/wiki/add/person            신규 인물 추가
/wiki/:wikiId               위키 상세
/wiki/:wikiId/relations     관계도
/wiki/register              기존 위키 수정 진입
/wiki/register/person       기존 인물 수정
/wiki/reviews/*             신청 위키 검수
/my                         마이 요약
/my/profile                 내 정보 변경
/my/password                비밀번호 변경
```

## API 환경 설정

Axios는 개발 모드에서 `/api` 요청을 Vite 프록시로 전달하며, 기본 대상은 `http://localhost:8080`이다. 실제 개발·임시 API 또는 배포 API 주소는 `.env.example`을 복사한 뒤 로컬 환경 파일에 설정한다.

```bash
# 개발·임시 백엔드 주소
VITE_API_DEVELOPMENT_URL=http://localhost:8080

# 배포 백엔드 주소
VITE_API_PRODUCTION_URL=https://api.example.com
```

- 개발 서버에서는 브라우저가 `/api/*`로 요청하고 Vite가 `VITE_API_DEVELOPMENT_URL`로 전달한다.
- 프로덕션 빌드에서는 `VITE_API_PRODUCTION_URL`을 사용한다. 값이 없으면 같은 도메인의 `/api`를 사용한다.
- `.env.*` 파일은 Git에 포함하지 않는다. 배포 주소는 Vercel 환경 변수에도 `VITE_API_PRODUCTION_URL`로 등록한다.

## 스타일·UI·접근성 규칙

- Tailwind CSS와 기존 디자인 토큰을 우선 사용한다. 전역 색상·폰트·focus 스타일은 `src/index.css`에서 관리한다.
- 텍스트는 `text-display`, `text-headline`, `text-title`, `text-body`, `text-label`, `text-caption` 등 `@theme`의 역할 기반 위계를 사용하고, `font-bold`·`font-medium`으로 강조도를 정한다.
- 색상은 축약 팔레트만 기본으로 사용한다. `bg-canvas`, `bg-surface`, `border-border`, `text-text-primary`, `text-text-secondary`, `text-text-muted`와 역할별 `teal-*`, `blue-*`, `amber-*`, `red-*` 토큰을 우선한다.
- 피그마에 유사한 색상이 여러 개 있어도 새 HEX나 임의 Tailwind 색상을 추가하지 않는다. 의미와 명도에 가장 가까운 축약 팔레트 토큰으로 매핑한다. 브랜드·일러스트·이미지 콘텐츠, 캘린더 상태처럼 표현 자체가 의미인 색만 원본 색상을 유지한다.
- 모바일 높이는 `h-screen`보다 `min-h-dvh`를 우선하며, 화면 크기에 따라 달라지는 요소는 고정 폭보다 `w-full`, `max-w-*`, `clamp()`를 사용한다.
- 공통 UI는 데이터나 정책을 소유하지 않는다. 필요한 값은 feature 또는 페이지가 props로 전달한다.
- 페이지 이동에는 `Link`, 동작 실행에는 `button`을 사용한다. 아이콘 버튼에는 접근 가능한 이름을 제공하고, 현재 링크에는 `aria-current="page"`를 준다.
- 클릭 요소는 최소 `36px × 36px`로 유지한다. 로딩·빈·오류·재시도 상태를 구현하고 키보드 focus를 제거하지 않는다.

## 주석 및 함수 선언 규칙

- **중요한 핵심 함수, 컴포넌트, custom hook, API 함수, 복잡한 비즈니스 기능에는 한글 JSDoc 주석을 반드시 작성한다.**
- 주석은 대상 바로 위에 `/** ... */` 형식으로 작성하며, 기능의 역할과 필요 시 중요한 이유 또는 제약을 설명한다.
- 단순한 JSX, 자명한 변수, 한 줄짜리 표현식에는 불필요한 주석을 작성하지 않는다.
- 함수와 컴포넌트는 `function Func() {}`보다 화살표 함수인 `const Func = () => {}` 선언 방식을 우선 권장한다.
- hoisting이 필요하거나 함수 선언식이 더 명확한 경우에만 `function`을 사용한다.

```jsx
/** 선택한 부스를 관심 목록에 추가하거나 이미 추가된 경우 제거한다. */
const toggleFavoriteBooth = (boothId) => {
  // 상태 변경 로직
}

/** 공지 목록 서버 상태를 조회하고 캐싱한다. */
const useNotices = (page = 0) => {
  return useQuery({
    queryKey: ['notices', page],
    queryFn: () => getNotices(page),
  })
}

/** 공지 상세 내용을 표시하고 이전 화면으로 돌아갈 수 있게 한다. */
const NoticeDetailScreen = () => <section>{/* 화면 UI */}</section>
```

## 코드 품질

PR을 열기 전에 다음을 실행한다.

```bash
npm run format
npm test
npm run lint
npm run build
```

## 커밋 및 Pull Request 규칙

- Conventional Commits 형식을 사용한다. 예: `feat(booths): 부스 필터 추가`
- 커밋 전 변경 파일의 포맷과 린트를 실행한다.
- `main` 브랜치는 PR 없이 push하지 않는다. 승인 1명 이상, 모든 PR 대화 해결, CI 통과를 요구하며 force push와 브랜치 삭제를 금지한다.

PR 리뷰 체크:

- [ ] 페이지에 도메인 로직을 넣지 않았습니다.
- [ ] feature 내부 파일을 외부에서 직접 import하지 않았습니다.
- [ ] API 요청은 `apiClient`와 TanStack Query를 사용합니다.
- [ ] 중요한 함수·컴포넌트·기능에 한글 JSDoc(`/** */`) 주석을 작성했습니다.
- [ ] 함수와 컴포넌트는 화살표 함수 선언을 우선 적용했습니다.
- [ ] 로딩, 빈 상태, 오류 상태와 접근성을 확인했습니다.
- [ ] 480px 이하 모바일 화면과 데스크톱 프리뷰를 확인했습니다.

## 개발 품질 및 Git 워크플로

### 브랜치 운영

브랜치 이름은 아래 형식을 권장한다.

```text
feat/login-page
fix/auth-redirect
```

현재 GitHub 저장소에서는 브랜치 이름을 자동으로 강제하지 않는다. 팀원은 권장 형식을 따른다.

### 커밋 메시지

커밋은 Conventional Commits 형식을 사용한다.

```text
feat(scope): 변경 내용
```

허용하는 type은 `feat`, `fix`, `design`, `style`, `refactor`, `perf`, `test`, `docs`, `chore`, `build`, `ci`, `revert`다. `scope`는 kebab-case로 작성한다.

```text
feat(auth): 로그인 화면 추가
fix(api-client): API 오류 처리 수정
design(home): 메인 배너 여백 조정
refactor(components): 공통 버튼 구조 정리
docs(readme): 개발 규칙 문서화
```

### 로컬 커밋 검사

커밋 전 Husky와 lint-staged가 자동으로 다음을 실행한다.

```text
git commit
  ├─ 변경된 JS/JSX 파일 ESLint 검사 및 자동 수정
  ├─ 변경된 파일 Prettier 포맷
  └─ Commitlint 커밋 메시지 형식 검사
```

PR 전에는 다음을 실행한다.

```bash
npm run format
npm test
npm run lint
npm run build
```

### GitHub Actions

PR과 `main` 브랜치 push 시 `format`, `test`, `lint`, `build` 검사를 실행한다. PR의 커밋 메시지가 Conventional Commits 형식을 따르는지 `commit-messages` 검사도 실행한다.

GitHub Actions workflow를 저장소에 push한 뒤, 해당 검사는 `main` 병합의 필수 조건으로 설정한다.

```text
format · test · lint · build
commit-messages
```

### main 브랜치 보호

`main` 브랜치에는 GitHub Ruleset `main-protection`을 적용한다.

- `main`에 직접 push하지 않는다. 모든 변경은 Pull Request로 병합한다.
- PR의 모든 대화를 해결한 뒤에만 병합한다.
- force push와 브랜치 삭제를 차단한다.
- Copilot 자동 코드 리뷰 ruleset은 사용하지 않는다.
- CI workflow가 한 번 실행된 후 `format · test · lint · build`, `commit-messages`를 merge 필수 status check로 추가한다.

### AI 코드 리뷰

GitHub Copilot 자동 코드 리뷰는 사용하지 않는다. 코드 리뷰가 필요하면 Codex에게 수동으로 요청한다.

```text
현재 변경사항을 main 브랜치 기준으로 코드리뷰해줘.
버그, React 구조 위반, API/상태 관리 문제, 접근성, 모바일 UI 회귀를 확인해줘.
수정은 하지 말고 리뷰만 해줘.
```

PR 생성 후에는 아래처럼 요청할 수 있다.

```text
PR 코드리뷰해줘.
필수 수정 사항만 우선순위와 파일/라인 기준으로 알려줘.
```

### Vercel 배포

Vercel과 GitHub 저장소를 연결해 배포한다.

```text
feature branch push 또는 PR 생성 → Vercel Preview 배포
main 브랜치 병합 → Vercel Production 배포
```

GitHub Actions는 코드 품질 검사만 담당하며, 별도의 GitHub Actions 배포 workflow는 사용하지 않는다.
