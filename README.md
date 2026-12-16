# NOSPO

웹툰을 보다가 등장인물과 관계를 다시 확인하려고 검색하는 과정에서 스포일러를 접하는 불편함을 바탕으로 시작한 프로젝트입니다. 작품 정보와 인물·관계를 정리하고 읽은 지점을 기록할 수 있는 서비스를 지향합니다. 현재 배포되어 있으며 프론트엔드 디자인을 개선하고 있습니다.

삼육대학교 캡스톤 팀 프로젝트로, 영규는 **PM으로서 기획과 문서화를 담당하고 프론트엔드 전반을 재구성**했습니다. 개발 과정에서 AI를 활용했으며, 백엔드는 다른 팀원이 담당했습니다. 이 저장소는 프론트엔드입니다. [백엔드 저장소](https://github.com/GyoseungKu/NOSPO_Back)

## 주요 기능

- 도서 검색과 위키 목록·상세, 인물 및 그룹 정보
- 읽은 지점 기록과 인물 관계도
- 위키 등록·수정 및 검수 흐름
- 회원가입, 로그인, 마이페이지

## 프로젝트에서 맡은 역할

PM으로서 서비스 기획과 문서화를 담당하고, 프론트엔드를 전반적으로 다시 구성했습니다. 화면 흐름과 기능을 정리하고 이를 프론트엔드 구조와 연결하는 데 집중했습니다. 코드 작성에는 AI를 활용했고, 백엔드는 팀원이 담당했습니다.

## 프론트엔드 구성

- **도메인별 구성**: 인증, 홈, 독서 기록, 위키, 사용자 정보 등의 기능을 `src/features`에 구분합니다.
- **데이터와 UI 상태**: TanStack Query로 서버 데이터 조회와 캐싱을 다루고, Zustand로 공유 클라이언트 상태를 관리합니다.
- **화면 전환**: React Router와 지연 로딩을 사용해 화면을 연결합니다.
- **모바일 화면**: 모바일 뷰포트와 데스크톱의 중앙 모바일 프리뷰를 고려한 공통 레이아웃을 사용합니다.
- **개발 품질**: Vitest, ESLint, Prettier 및 GitHub Actions를 활용합니다.

기능별 API 호출, 공통 클라이언트와 개발 환경에 대한 자세한 내용은 아래 아키텍처 가이드에서 확인할 수 있습니다.

## 시작하기

```bash
npm install
cp .env.example .env.local
npm run dev
```

백엔드 주소 등 환경 설정은 아래 **API 환경 설정**을 참고하세요. 개발 모드의 인증 API는 테스트 데이터를 사용합니다.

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
