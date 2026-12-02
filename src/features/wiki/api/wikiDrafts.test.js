import { beforeEach, expect, it, vi } from 'vitest'

vi.mock('@/lib/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    request: vi.fn(),
  },
}))

import { apiClient } from '@/lib/api-client'
import {
  createWikiAffiliation,
  createWikiDraft,
  editWikiDraft,
  submitWikiDraft,
  uploadWikiDraftAsset,
} from './wikiDrafts'

beforeEach(() => {
  vi.clearAllMocks()
})

it('단체 프로필 편집은 현재 ETag를 보내고 새 ETag를 반환한다', async () => {
  apiClient.request.mockResolvedValue({
    data: { data: { profileId: 'profile-1' } },
    headers: { etag: '"2"' },
  })
  const body = { name: '단체', description: '', revealAt: { unit: 'PAGE', value: 5 } }
  expect(
    await editWikiDraft({
      method: 'put',
      draftId: 'draft-1',
      path: 'organizations/org-1/profiles/profile-1',
      body,
      etag: '"1"',
    }),
  ).toEqual({ data: { profileId: 'profile-1' }, etag: '"2"' })
  expect(apiClient.request).toHaveBeenCalledWith({
    method: 'put',
    url: '/v1/wiki/drafts/draft-1/organizations/org-1/profiles/profile-1',
    data: body,
    headers: { 'If-Match': '"1"' },
  })
})

it('createWikiDraft는 초안 생성 응답 데이터와 ETag를 반환한다', async () => {
  apiClient.post.mockResolvedValue({
    data: { data: { draftId: 'draft-1' } },
    headers: { etag: 'W/"1"' },
  })

  const result = await createWikiDraft({
    bookId: 'book-1',
    mode: 'CREATE',
    position: { unit: 'EPISODE', value: 12 },
  })

  expect(result).toEqual({ data: { draftId: 'draft-1' }, etag: 'W/"1"' })
  expect(apiClient.post).toHaveBeenCalledWith('/v1/wiki/drafts', {
    bookId: 'book-1',
    mode: 'CREATE',
    position: { unit: 'EPISODE', value: 12 },
  })
})

it('uploadWikiDraftAsset는 Content-Type을 수동 지정하지 않고 If-Match 헤더만 전달한다', async () => {
  apiClient.post.mockResolvedValue({
    data: { data: { assetId: 'asset-1' } },
    headers: { etag: 'W/"2"' },
  })
  const file = new File(['hello'], 'avatar.png', { type: 'image/png' })

  const result = await uploadWikiDraftAsset({ draftId: 'draft-1', file, etag: 'W/"1"' })

  expect(result).toEqual({ data: { assetId: 'asset-1' }, etag: 'W/"2"' })
  const [url, body, config] = apiClient.post.mock.calls[0]
  expect(url).toBe('/v1/wiki/drafts/draft-1/assets')
  expect(body).toBeInstanceOf(FormData)
  expect(config).toEqual({ headers: { 'If-Match': 'W/"1"', 'Content-Type': undefined } })
})

it('submitWikiDraft는 If-Match와 Idempotency-Key 헤더를 포함해 제출한다', async () => {
  apiClient.post.mockResolvedValue({ data: { data: { submissionId: 'sub-1' } } })

  const result = await submitWikiDraft({
    draftId: 'draft-1',
    etag: 'W/"3"',
    idempotencyKey: 'idem-1',
  })

  expect(result).toEqual({ submissionId: 'sub-1' })
  expect(apiClient.post).toHaveBeenCalledWith(
    '/v1/wiki/drafts/draft-1/submissions',
    {},
    {
      headers: {
        'If-Match': 'W/"3"',
        'Idempotency-Key': 'idem-1',
      },
    },
  )
})

it('createWikiAffiliation은 선택한 단체 ID를 소속 관계로 저장한다', async () => {
  apiClient.post.mockResolvedValue({
    data: { data: { relationId: 'relation-1' } },
    headers: { etag: 'W/"3"' },
  })

  await createWikiAffiliation({
    draftId: 'draft-1',
    characterId: 'character-1',
    organizationId: 'organization-1',
    position: { unit: 'EPISODE', value: 12 },
    etag: 'W/"2"',
  })

  expect(apiClient.post).toHaveBeenCalledWith(
    '/v1/wiki/drafts/draft-1/relations',
    {
      from: { type: 'CHARACTER', id: 'character-1' },
      to: { type: 'ORGANIZATION', id: 'organization-1' },
      type: 'AFFILIATION',
      description: '',
      revealAt: { unit: 'EPISODE', value: 12 },
      sourcePosition: { unit: 'EPISODE', value: 12 },
      events: [],
    },
    { headers: { 'If-Match': 'W/"2"' } },
  )
})
