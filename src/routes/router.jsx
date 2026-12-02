import { Suspense, lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { MainLayout } from '@/components/layout/MainLayout'
import { RootLayout } from '@/components/layout/RootLayout'
import { ROUTES } from '@/constants/routes'
import { PageSkeleton, ListRowsSkeleton, ReviewDetailSkeleton } from '@/components/common-ui'
import { WikiEntityPageSkeleton } from '@/features/wiki/components/WikiEntitySkeleton'

const AuthCompletePage = lazy(() => import('@/pages/AuthCompletePage'))
const AuthLoginPage = lazy(() => import('@/pages/AuthLoginPage'))
const AuthKakaoCallbackPage = lazy(() => import('@/pages/AuthKakaoCallbackPage'))
const AuthPasswordResetPage = lazy(() => import('@/pages/AuthPasswordResetPage'))
const AuthSignupPage = lazy(() => import('@/pages/AuthSignupPage'))
const CommonUiPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/pages/dev/CommonUiPreviewPage'))
  : null
const HomePage = lazy(() => import('@/pages/HomePage'))
const InputPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/pages/dev/InputPreviewPage'))
  : null
const DevAdminPage = lazy(() => import('@/pages/dev/DevAdminPage'))
const AdminPage = lazy(() => import('@/pages/AdminPage'))
const MyPage = lazy(() => import('@/pages/MyPage'))
const MyPasswordPage = lazy(() => import('@/pages/MyPasswordPage'))
const MyProfilePage = lazy(() => import('@/pages/MyProfilePage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'))
const ReadingPage = lazy(() => import('@/pages/ReadingPage'))
const WikiAddEmptyPage = lazy(() => import('@/pages/WikiAddEmptyPage'))
const WikiAddPage = lazy(() => import('@/pages/WikiAddPage'))
const WikiDetailPage = lazy(() => import('@/pages/WikiDetailPage'))
const WikiDraftPage = lazy(() => import('@/pages/WikiDraftPage'))
const WikiListPage = lazy(() => import('@/pages/WikiListPage'))
const WikiRegisterEntryPage = lazy(() => import('@/pages/WikiRegisterEntryPage'))
const WikiRegisterGroupDetailPage = lazy(() => import('@/pages/WikiRegisterGroupDetailPage'))
const WikiRegisterGroupPage = lazy(() => import('@/pages/WikiRegisterGroupPage'))
const WikiRegisterPersonPage = lazy(() => import('@/pages/WikiRegisterPersonPage'))
const WikiRelationshipPage = lazy(() => import('@/pages/WikiRelationshipPage'))
const WikiReviewListPage = lazy(() => import('@/pages/WikiReviewListPage'))
const WikiReviewProgressPage = lazy(() => import('@/pages/WikiReviewProgressPage'))
const WikiSearchPage = lazy(() => import('@/pages/WikiSearchPage'))
const WikiViewGroupDetailPage = lazy(() => import('@/pages/WikiViewGroupDetailPage'))
const WikiViewGroupPage = lazy(() => import('@/pages/WikiViewGroupPage'))

/** lazy page가 로드되는 동안 빈 상태를 렌더링한다. */
const renderPage = (Page, fallback = null) => (
  <Suspense fallback={fallback}>
    <Page />
  </Suspense>
)

/** 피그마 화면 이동 흐름을 기준으로 구성한 애플리케이션 라우터다. */
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: ROUTES.ONBOARDING, element: renderPage(OnboardingPage) },
      ...(CommonUiPreviewPage
        ? [{ path: ROUTES.COMMON_UI_PREVIEW, element: renderPage(CommonUiPreviewPage) }]
        : []),
      { path: ROUTES.AUTH_LOGIN, element: renderPage(AuthLoginPage) },
      { path: ROUTES.AUTH_KAKAO_CALLBACK, element: renderPage(AuthKakaoCallbackPage) },
      { path: ROUTES.AUTH_PASSWORD_RESET, element: renderPage(AuthPasswordResetPage) },
      { path: ROUTES.AUTH_SIGNUP, element: renderPage(AuthSignupPage) },
      { path: ROUTES.AUTH_SIGNUP_VERIFY, element: renderPage(AuthSignupPage) },
      { path: ROUTES.AUTH_EMAIL_CONFIRM, element: renderPage(AuthSignupPage) },
      { path: ROUTES.AUTH_COMPLETE, element: renderPage(AuthCompletePage) },
      ...(import.meta.env.DEV
        ? [{ path: ROUTES.DEV_INPUT_PREVIEW, element: renderPage(InputPreviewPage) }]
        : []),
      { path: ROUTES.ADMIN, element: renderPage(AdminPage) },
      { path: ROUTES.ADMIN_WIKI, element: renderPage(DevAdminPage) },
      {
        element: <MainLayout />,
        children: [
          { path: ROUTES.HOME, element: renderPage(HomePage, <PageSkeleton page="home" />) },
          {
            path: ROUTES.READING,
            element: renderPage(ReadingPage, <PageSkeleton page="reading" />),
          },
          { path: ROUTES.WIKI, element: renderPage(WikiListPage, <PageSkeleton page="wiki" />) },
          { path: ROUTES.WIKI_SEARCH, element: renderPage(WikiSearchPage) },
          { path: ROUTES.WIKI_ADD_EMPTY, element: renderPage(WikiAddEmptyPage) },
          { path: ROUTES.WIKI_ADD_PAGE, element: renderPage(WikiAddPage) },
          { path: ROUTES.WIKI_ADD_PERSON, element: renderPage(WikiRegisterPersonPage) },
          {
            path: ROUTES.WIKI_DETAIL,
            element: renderPage(WikiDetailPage, <WikiEntityPageSkeleton />),
          },
          { path: ROUTES.WIKI_DRAFT, element: renderPage(WikiDraftPage) },
          { path: ROUTES.WIKI_RELATION, element: renderPage(WikiRelationshipPage) },
          { path: ROUTES.WIKI_REGISTER, element: renderPage(WikiRegisterEntryPage) },
          { path: ROUTES.WIKI_REGISTER_PERSON, element: renderPage(WikiRegisterPersonPage) },
          { path: ROUTES.WIKI_REGISTER_GROUP, element: renderPage(WikiRegisterGroupPage) },
          {
            path: ROUTES.WIKI_REGISTER_GROUP_DETAIL,
            element: renderPage(WikiRegisterGroupDetailPage),
          },
          { path: ROUTES.WIKI_VIEW_GROUP, element: renderPage(WikiViewGroupPage) },
          { path: ROUTES.WIKI_VIEW_GROUP_DETAIL, element: renderPage(WikiViewGroupDetailPage) },
          {
            path: ROUTES.WIKI_REVIEW_LIST,
            element: renderPage(
              WikiReviewListPage,
              <div className="px-5 pt-5">
                <ListRowsSkeleton label="검수 내역을 불러오고 있어요" />
              </div>,
            ),
          },
          {
            path: ROUTES.WIKI_REVIEW_PROGRESS,
            element: renderPage(
              WikiReviewProgressPage,
              <div className="px-5 pt-5">
                <ReviewDetailSkeleton />
              </div>,
            ),
          },
          { path: ROUTES.MY, element: renderPage(MyPage, <PageSkeleton page="my" />) },
          {
            path: ROUTES.MY_PROFILE,
            element: renderPage(
              MyProfilePage,
              <div className="px-5 pt-5">
                <ListRowsSkeleton label="회원 정보를 불러오고 있어요" />
              </div>,
            ),
          },
          { path: ROUTES.MY_PASSWORD, element: renderPage(MyPasswordPage) },
        ],
      },
      { path: '*', element: renderPage(NotFoundPage) },
    ],
  },
])
