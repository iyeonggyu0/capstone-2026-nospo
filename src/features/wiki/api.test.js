import { expect, it, vi } from 'vitest'

vi.mock('@/lib/api-client', () => ({ apiClient: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))

import { apiClient } from '@/lib/api-client'
import {
  addBookToShelf,
  findShelfBook,
  getConversation,
  getShelf,
  getWikiEntities,
  getWikiEntity,
  updateShelfProgress,
} from './api'

it('대화 상세의 서버 제목을 조회한다', async () => {
  apiClient.get.mockResolvedValueOnce({ data: { data: { title: '인물 관련 질문' } } })
  expect(await getConversation('dialog/id')).toEqual({ title: '인물 관련 질문' })
  expect(apiClient.get).toHaveBeenLastCalledWith('/v1/ai/conversations/dialog%2Fid')
})

it('서재 API는 초기 및 다음 페이지 요청과 응답을 전달한다', async () => {
  const page = { items: [{ bookId: 1 }], hasNext: true, nextCursor: 'next' }
  apiClient.get.mockResolvedValue({ data: { data: page } })
  const { signal } = new AbortController()
  const params = { bookType: 'BOOK', sort: 'TITLE', signal }

  expect(await getShelf(params)).toEqual(page)
  expect(await getShelf({ ...params, cursor: 'next' })).toEqual(page)
  expect(apiClient.get.mock.calls).toEqual([
    [
      '/v1/me/shelf',
      { params: { bookType: 'BOOK', sort: 'TITLE', cursor: undefined, limit: 6 }, signal },
    ],
    [
      '/v1/me/shelf',
      { params: { bookType: 'BOOK', sort: 'TITLE', cursor: 'next', limit: 6 }, signal },
    ],
  ])
})

it('검색 도서를 서재에 추가할 때 독서 지점을 보내고 서버의 판본을 반환한다', async () => {
  const result = { book: { bookId: 'permanent-id' }, currentPosition: { unit: 'PAGE', value: 10 } }
  apiClient.post.mockResolvedValueOnce({ data: { data: result } })
  expect(await addBookToShelf({ bookId: 'search-id', position: result.currentPosition })).toEqual(
    result,
  )
  expect(apiClient.post).toHaveBeenCalledWith('/v1/me/shelf', {
    bookId: 'search-id',
    position: result.currentPosition,
  })
})

it('공개 위키 요청은 읽은 지점과 식별자를 전달한다', async () => {
  apiClient.get.mockResolvedValue({ data: { data: { items: [] } } })
  await getWikiEntities({ bookId: 'book', kind: 'characters', positionValue: 10, cursor: 'next' })
  expect(apiClient.get).toHaveBeenLastCalledWith('/v1/books/book/wiki/characters', {
    params: { positionValue: 10, cursor: 'next' },
    signal: undefined,
  })
  await getWikiEntity({
    bookId: 'book',
    kind: 'organizations',
    entityId: 'group',
    positionValue: 10,
  })
  expect(apiClient.get).toHaveBeenLastCalledWith('/v1/books/book/wiki/organizations/group', {
    params: { positionValue: 10 },
    signal: undefined,
  })
})

it('진도 변경은 조회한 ETag를 그대로 보내고 없으면 수정하지 않는다', async () => {
  apiClient.get.mockReset()
  apiClient.patch.mockReset()
  apiClient.get.mockResolvedValueOnce({
    headers: { etag: '"v1"' },
    data: { data: { currentPosition: { unit: 'PAGE', value: 0 } } },
  })
  apiClient.patch.mockResolvedValueOnce({
    data: { data: { currentPosition: { unit: 'PAGE', value: 100 } } },
  })
  expect(await updateShelfProgress('book', { unit: 'PAGE', value: 100 })).toBe(true)
  expect(apiClient.patch).toHaveBeenCalledWith(
    '/v1/me/shelf/book/progress',
    { position: { unit: 'PAGE', value: 100 } },
    { headers: { 'If-Match': '"v1"' } },
  )
  apiClient.patch.mockClear()
  apiClient.get.mockResolvedValueOnce({ headers: {}, data: { data: {} } })
  await expect(updateShelfProgress('book', { unit: 'PAGE', value: 100 })).rejects.toThrow(
    'PROGRESS_ETAG_MISSING',
  )
  expect(apiClient.patch).not.toHaveBeenCalled()
})

it('읽기 지점이 이미 같으면 진도 수정 요청을 보내지 않는다', async () => {
  apiClient.get.mockReset()
  apiClient.patch.mockReset()
  const progress = { currentPosition: { unit: 'PAGE', value: 100 } }
  apiClient.get.mockResolvedValueOnce({ headers: { etag: '"v2"' }, data: { data: progress } })
  expect(await updateShelfProgress('book', { unit: 'PAGE', value: 100 })).toBe(false)
  expect(apiClient.patch).not.toHaveBeenCalled()
})

it('서재 중복 판본은 전체 페이지를 검색하고 ISBN이 모호하면 임의로 선택하지 않는다', async () => {
  apiClient.get.mockReset()
  apiClient.get
    .mockResolvedValueOnce({
      data: {
        data: {
          items: [{ book: { bookId: 'a', isbn: '123' } }],
          hasNext: true,
          nextCursor: 'next',
        },
      },
    })
    .mockResolvedValueOnce({
      data: { data: { items: [{ book: { bookId: 'b', isbn: '123' } }], hasNext: false } },
    })
  expect(await findShelfBook({ bookId: 'temporary', bookType: 'BOOK', isbn: '123' })).toBeNull()
  expect(apiClient.get).toHaveBeenCalledTimes(2)
})
