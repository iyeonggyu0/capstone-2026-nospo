import { beforeEach, expect, it, vi } from 'vitest'
vi.mock('@/lib/api-client', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))
import { apiClient } from '@/lib/api-client'
import { createRelationship, getRelationshipHistory } from './relationship'
beforeEach(() => {
  vi.clearAllMocks()
})
it('기록의 모든 페이지를 조회하고 각 관계도 상세를 읽는다', async () => {
  apiClient.get
    .mockResolvedValueOnce({
      data: { data: { items: [{ graphId: 'a' }], hasNext: true, nextCursor: 'next' } },
    })
    .mockResolvedValueOnce({ data: { data: { items: [{ graphId: 'b' }], hasNext: false } } })
    .mockResolvedValueOnce({ data: { data: { graphId: 'a' } } })
    .mockResolvedValueOnce({ data: { data: { graphId: 'b' } } })
  expect(await getRelationshipHistory('book')).toEqual([{ graphId: 'a' }, { graphId: 'b' }])
  expect(apiClient.get).toHaveBeenCalledTimes(4)
})
it('생성 요청에 중복 방지 키를 전달한다', async () => {
  apiClient.post.mockResolvedValue({ data: { data: { jobId: 'job' } } })
  await createRelationship({ bookId: 'book', position: { unit: 'EPISODE', value: 30 } }, 'key')
  expect(apiClient.post).toHaveBeenCalledWith(
    '/v1/ai/graphs',
    { bookId: 'book', position: { unit: 'EPISODE', value: 30 } },
    { headers: { 'Idempotency-Key': 'key' } },
  )
})
