import { apiClient } from '@/lib/api-client'

/** 현재 도서의 접근 가능한 관계도 기록 전체와 각 결과를 조회한다. */
export const getRelationshipHistory = async (bookId, signal) => {
  const items = []
  let cursor
  do {
    const page = (
      await apiClient.get('/v1/me/ai/graphs', { params: { bookId, cursor, limit: 100 }, signal })
    ).data.data
    items.push(...(page.items ?? []))
    cursor = page.hasNext ? page.nextCursor : null
    if (page.hasNext && !cursor) throw new Error('INVALID_GRAPH_CURSOR')
  } while (cursor)
  return Promise.all(
    items.map((item) => {
      if (!item.graphId) throw new Error('INVALID_GRAPH_SUMMARY')
      return getRelationshipResult(item.graphId, signal)
    }),
  )
}

/** 저장된 관계도 결과를 조회한다. */
export const getRelationshipResult = async (id, signal) =>
  (await apiClient.get(`/v1/ai/graphs/${encodeURIComponent(id)}`, { signal })).data.data

/** 명시적인 생성 요청에만 토큰을 예약한다. */
export const createRelationship = async (body, key) =>
  (await apiClient.post('/v1/ai/graphs', body, { headers: { 'Idempotency-Key': key } })).data.data

/** 관계도 생성 작업과 토큰 처리 상태를 조회한다. */
export const getRelationshipJob = async (id, signal) =>
  (await apiClient.get(`/v1/ai/jobs/${encodeURIComponent(id)}`, { signal })).data.data
