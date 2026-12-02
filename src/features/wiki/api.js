import { apiClient } from '@/lib/api-client'

/** 서재의 도서 유형별 목록을 조회한다. */
export const getShelf = async ({ bookType, sort, cursor, signal }) =>
  (await apiClient.get('/v1/me/shelf', { params: { bookType, sort, cursor, limit: 6 }, signal }))
    .data.data

/** 검색 조건에 맞는 판본 목록을 조회한다. */
export const searchBooks = async ({ query, type, cursor, signal }) =>
  (await apiClient.get('/v1/books/search', { params: { query, type, cursor }, signal })).data.data

/** 로그인한 사용자의 최근 검색 이력을 조회한다. */
export const getSearchHistory = async ({ signal }) =>
  (await apiClient.get('/v1/me/search-history', { params: { limit: 5 }, signal })).data.data

/** 검색 결과를 서재에 등록하고 영구 판본 식별자와 진도를 받는다. */
export const addBookToShelf = async ({ bookId, position }) =>
  (await apiClient.post('/v1/me/shelf', { bookId, position })).data.data

/** 서재에 등록된 도서와 현재 독서 지점을 조회한다. */
export const getShelfBook = async (bookId, signal) =>
  (await apiClient.get(`/v1/me/shelf/${encodeURIComponent(bookId)}`, { signal })).data.data

/** 전체 회차·페이지 수를 포함한 도서 상세를 조회한다. */
export const getBook = async (bookId, signal) =>
  (await apiClient.get(`/v1/books/${encodeURIComponent(bookId)}`, { signal })).data.data

/** 이미 서재에 등록된 동일 판본을 식별자로 찾아 반환한다. */
export const findShelfBook = async (book) => {
  let cursor
  const matches = []
  do {
    const page = await getShelf({ bookType: book.bookType, sort: 'RECENT_ACTIVITY', cursor })
    matches.push(
      ...(page.items ?? []).filter(
        ({ book: saved }) =>
          saved?.bookId === book.bookId || (book.isbn && saved?.isbn === book.isbn),
      ),
    )
    cursor = page.hasNext ? page.nextCursor : null
    if (page.hasNext && !cursor) throw new Error('INVALID_SHELF_CURSOR')
  } while (cursor)
  const exact = matches.find(({ book: saved }) => saved.bookId === book.bookId)
  return exact ?? (matches.length === 1 ? matches[0] : null)
}

/** 현재 버전을 확인한 뒤 서재 독서 진도를 갱신한다. */
export const updateShelfProgress = async (bookId, position) => {
  const url = `/v1/me/shelf/${encodeURIComponent(bookId)}/progress`
  const current = await apiClient.get(url)
  if (!current.headers?.etag) throw new Error('PROGRESS_ETAG_MISSING')
  if (
    current.data?.data?.currentPosition?.unit === position.unit &&
    current.data.data.currentPosition.value === position.value
  )
    return current.data.data
  return (
    await apiClient.patch(url, { position }, { headers: { 'If-Match': current.headers.etag } })
  ).data.data
}

export const getConversations = async (bookId) =>
  (await apiClient.get('/v1/me/ai/conversations', { params: { bookId, limit: 20 } })).data.data

export const getConversation = async (id) =>
  (await apiClient.get(`/v1/ai/conversations/${encodeURIComponent(id)}`)).data.data

export const getConversationMessages = async (id, cursor) =>
  (await apiClient.get(`/v1/ai/conversations/${id}/messages`, { params: { cursor, limit: 100 } }))
    .data.data

export const askWikiQuestion = async (body, key) =>
  (await apiClient.post('/v1/ai/questions', body, { headers: { 'Idempotency-Key': key } })).data
    .data

export const getWikiQuestion = async (id) =>
  (await apiClient.get(`/v1/ai/questions/${id}`)).data.data

/** 공개된 인물 또는 단체를 읽은 지점에 맞춰 조회한다. */
export const getWikiEntities = async ({ bookId, kind, positionValue, cursor, signal }) =>
  (
    await apiClient.get(`/v1/books/${encodeURIComponent(bookId)}/wiki/${kind}`, {
      params: { positionValue, cursor },
      signal,
    })
  ).data.data

/** 공개 인물 또는 단체의 프로필과 항목을 조회한다. */
export const getWikiEntity = async ({ bookId, kind, entityId, positionValue, signal }) =>
  (
    await apiClient.get(
      `/v1/books/${encodeURIComponent(bookId)}/wiki/${kind}/${encodeURIComponent(entityId)}`,
      {
        params: { positionValue },
        signal,
      },
    )
  ).data.data
