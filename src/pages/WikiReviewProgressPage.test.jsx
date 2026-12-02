import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import WikiReviewProgressPage from './WikiReviewProgressPage'

vi.mock('@/features/auth', () => ({
  useIsLoggedIn: () => true,
  useAuth: (selector) => selector({ status: 'authenticated' }),
}))
vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }) => ({
    data:
      queryKey[0] === 'wikiReview'
        ? { status: queryKey[1], bookId: 'book', submittedAt: '2026-01-01' }
        : { title: '도서' },
  }),
}))

const renderStatus = (status) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/review/${status}`]}>
      <Routes>
        <Route path="/review/:reviewId" element={<WikiReviewProgressPage />} />
      </Routes>
    </MemoryRouter>,
  )

it('검수 결과에 맞는 안내와 단계 사이 연결선만 표시한다', () => {
  const approved = renderStatus('APPROVED')
  const rejected = renderStatus('REJECTED')
  const changes = renderStatus('CHANGES_REQUESTED')
  expect(approved).toContain('검수 결과가 승인되었어요.')
  expect(rejected).toContain('검수 결과가 반려되었어요.')
  expect(approved).not.toContain('한 항목을 수정해 주세요')
  expect(rejected).not.toContain('한 항목을 수정해 주세요')
  expect(changes).toContain('한 항목을 수정해 주세요')
  expect(approved.match(/min-h-12 w-px/g)).toHaveLength(2)
  expect(rejected.match(/min-h-12 w-px/g)).toHaveLength(2)
})
