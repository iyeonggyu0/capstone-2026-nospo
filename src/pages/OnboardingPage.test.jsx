import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ status: 'anonymous', restoreSession: vi.fn() }))
vi.mock('@/features/auth/store', () => ({ useAuth: (selector) => selector(auth) }))
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  Navigate: ({ to, replace }) => <span data-redirect={to} data-replace={String(replace)} />,
}))

import OnboardingPage from './OnboardingPage'

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <OnboardingPage />
    </MemoryRouter>,
  )

it('인증 상태에 따라 홈으로 이동하거나 온보딩과 복원 오류를 표시한다', () => {
  auth.status = 'authenticated'
  expect(render()).toContain('data-redirect="/home" data-replace="true"')
  auth.status = 'checking'
  expect(render()).not.toContain('회원가입')
  auth.status = 'anonymous'
  expect(render()).toContain('회원가입')
  auth.status = 'error'
  expect(render()).toContain('로그인 상태를 확인하지 못했어요')
  expect(render()).toContain('다시 시도')
})
