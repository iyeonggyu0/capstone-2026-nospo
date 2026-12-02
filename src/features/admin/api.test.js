import { beforeEach, expect, it, vi } from 'vitest'
vi.mock('@/lib/api-client', () => ({ apiClient: { get: vi.fn(), request: vi.fn() } }))
import { apiClient } from '@/lib/api-client'
import { adminApi } from './api'

beforeEach(() => vi.resetAllMocks())
it('공지 쓰기 전에 응답의 CSRF 토큰을 확인한다', async () => {
  apiClient.get.mockResolvedValue({
    headers: { 'x-csrf-token': 'token' },
    data: { data: { items: [] } },
  })
  await expect(adminApi.noticeToken()).resolves.toBe('token')
  expect(apiClient.get).toHaveBeenCalledWith('/v1/admin/notices', { params: { limit: 1 } })
  apiClient.get.mockResolvedValue({ headers: {}, data: { data: {} } })
  await expect(adminApi.noticeToken()).rejects.toThrow('공지 보안 토큰')
})
it('검수 상세의 ETag와 쓰기 요청 헤더를 보존한다', async () => {
  apiClient.get.mockResolvedValue({
    headers: { etag: '"v2"' },
    data: { data: { status: 'PENDING' } },
  })
  await expect(adminApi.read('/v1/admin/wiki/submissions/1')).resolves.toEqual({
    data: { status: 'PENDING' },
    etag: '"v2"',
  })
  apiClient.request.mockResolvedValue({ data: { data: { status: 'APPROVED' } } })
  await adminApi.write(
    'post',
    '/v1/admin/wiki/submissions/1/approve',
    { rewardAmount: 0 },
    { 'If-Match': '"v2"', 'Idempotency-Key': 'key' },
  )
  expect(apiClient.request).toHaveBeenCalledWith({
    method: 'post',
    url: '/v1/admin/wiki/submissions/1/approve',
    data: { rewardAmount: 0 },
    headers: { 'If-Match': '"v2"', 'Idempotency-Key': 'key' },
  })
})
