import { QueryClient } from '@tanstack/react-query'

/** 애플리케이션 전역에서 공유할 TanStack Query 클라이언트다. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 3 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})

// 검수·관리 작업은 처리 직전 최신 상태가 필요하다.
queryClient.setQueryDefaults(['admin'], { staleTime: 0 })

// 공개 위키는 같은 조건이면 30분간 재사용하고 비활성 캐시도 45분간 보관한다.
for (const key of [
  'metadata',
  'entities',
  'entity',
  'characters-ranked',
  'relationship-images',
  'image',
])
  queryClient.setQueryDefaults(['wiki', key], { staleTime: 30 * 60 * 1000, gcTime: 45 * 60 * 1000 })

/** 진도 변경 후 서재와 독서 기록이 이전 값을 표시하지 않게 한다. */
export const invalidateReadingQueries = (bookId) => {
  for (const queryKey of [['wiki', 'book', bookId], ['wiki', 'shelf'], ['home'], ['reading']])
    void queryClient.invalidateQueries({ queryKey })
}

/** AI 토큰 잔액과 거래 내역을 최신 상태로 갱신한다. */
export const invalidateCreditQueries = () => {
  for (const queryKey of [
    ['my', 'credits'],
    ['my', 'transactions'],
  ])
    void queryClient.invalidateQueries({ queryKey })
}

/** 초안과 검수 내역의 변경을 관련 목록에 반영한다. */
export const invalidateSubmissionQueries = () => {
  for (const queryKey of [
    ['my', 'drafts'],
    ['my', 'reviews'],
    ['my', 'reviewSummary'],
    ['wikiReviews'],
  ])
    void queryClient.invalidateQueries({ queryKey })
}
