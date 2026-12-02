import { afterEach, expect, it, vi } from 'vitest'
import {
  invalidateCreditQueries,
  invalidateReadingQueries,
  invalidateSubmissionQueries,
  queryClient,
} from './query-client'

afterEach(() => {
  queryClient.clear()
  vi.useRealTimers()
})

it('조회 결과를 3분 동안 재사용하고 관리 조회는 즉시 갱신한다', async () => {
  const queryFn = vi.fn().mockResolvedValue('결과')
  await queryClient.fetchQuery({ queryKey: ['wiki', 'test'], queryFn })
  await queryClient.fetchQuery({ queryKey: ['wiki', 'test'], queryFn })
  expect(queryFn).toHaveBeenCalledTimes(1)
  expect(queryClient.getDefaultOptions().queries.staleTime).toBe(180000)
  expect(queryClient.getQueryDefaults(['admin', 'review']).staleTime).toBe(0)
})

it('진도와 검수 변경 시 관련 캐시를 무효화한다', () => {
  const keys = [
    ['wiki', 'book', 'book'],
    ['wiki', 'shelf'],
    ['home', 'current'],
    ['reading', 'calendar'],
    ['my', 'drafts'],
    ['wikiReviews', 'all'],
  ]
  keys.forEach((key) => queryClient.setQueryData(key, {}))
  invalidateReadingQueries('book')
  invalidateSubmissionQueries()
  keys.forEach((key) => expect(queryClient.getQueryState(key).isInvalidated).toBe(true))
})

it('토큰 변경 시 잔액과 거래 내역만 무효화한다', () => {
  const keys = [
    ['my', 'credits'],
    ['my', 'transactions'],
    ['my', 'member'],
  ]
  keys.forEach((key) => queryClient.setQueryData(key, {}))
  invalidateCreditQueries()
  expect(queryClient.getQueryState(keys[0]).isInvalidated).toBe(true)
  expect(queryClient.getQueryState(keys[1]).isInvalidated).toBe(true)
  expect(queryClient.getQueryState(keys[2]).isInvalidated).toBe(false)
})

it('공개 위키는 30분간 재사용하고 진도 또는 버전이 달라지면 새로 조회한다', async () => {
  vi.useFakeTimers()
  const queryFn = vi.fn().mockResolvedValue('위키')
  const key = ['wiki', 'entities', 'book', 'characters', 'EPISODE', 10, 1]
  await queryClient.fetchQuery({ queryKey: key, queryFn })
  await vi.advanceTimersByTimeAsync(29 * 60 * 1000)
  await queryClient.fetchQuery({ queryKey: key, queryFn })
  expect(queryFn).toHaveBeenCalledTimes(1)
  await queryClient.fetchQuery({ queryKey: [...key.slice(0, -2), 11, 1], queryFn })
  await queryClient.fetchQuery({ queryKey: [...key.slice(0, -1), 2], queryFn })
  expect(queryFn).toHaveBeenCalledTimes(3)
  await vi.advanceTimersByTimeAsync(60 * 1000)
  await queryClient.fetchQuery({ queryKey: key, queryFn })
  expect(queryFn).toHaveBeenCalledTimes(4)
})

it('위키 이미지는 같은 경로를 30분간 재사용하고 경로가 달라지면 다시 조회한다', async () => {
  vi.useFakeTimers()
  const queryFn = vi.fn().mockResolvedValue('이미지')
  const key = ['wiki', 'image', '/v1/wiki/assets/123?positionValue=10']
  await queryClient.fetchQuery({ queryKey: key, queryFn })
  await vi.advanceTimersByTimeAsync(29 * 60 * 1000)
  await queryClient.fetchQuery({ queryKey: key, queryFn })
  expect(queryFn).toHaveBeenCalledTimes(1)
  await queryClient.fetchQuery({
    queryKey: ['wiki', 'image', '/v1/wiki/assets/123?positionValue=11'],
    queryFn,
  })
  expect(queryFn).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(60 * 1000)
  await queryClient.fetchQuery({ queryKey: key, queryFn })
  expect(queryFn).toHaveBeenCalledTimes(3)
})
