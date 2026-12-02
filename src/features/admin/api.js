import { apiClient } from '@/lib/api-client'

/** 관리자 API는 공통 인증과 서버의 권한 검사를 사용한다. */
export const adminApi = {
  list: async (path, params, signal) =>
    (await apiClient.get(path, { params: { limit: 20, ...params }, signal })).data.data,
  read: async (path, signal) => {
    const response = await apiClient.get(path, { signal })
    return { data: response.data.data, etag: response.headers.etag }
  },
  write: async (method, path, data, headers = {}) =>
    (await apiClient.request({ method, url: path, data, headers })).data?.data,
  noticeToken: async () => {
    const response = await apiClient.get('/v1/admin/notices', { params: { limit: 1 } })
    const token = response.headers['x-csrf-token']
    if (!token)
      throw new Error('공지 보안 토큰을 받지 못했어요. 서버의 CSRF 및 CORS 설정을 확인해 주세요.')
    return token
  },
}
