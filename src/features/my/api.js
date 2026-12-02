import { apiClient } from '@/lib/api-client'
import { kakaoAuthorizeUrl } from '@/lib/kakao-url'

/** 마이페이지의 회원 정보와 개인 활동을 조회한다. */
export const myApi = {
  member: async (signal) => (await apiClient.get('/v1/me', { signal })).data.data,
  updateNickname: async (nickname) =>
    (await apiClient.patch('/v1/me/nickname', { nickname })).data.data,
  reauthenticate: async (password, purpose = 'CHANGE_EMAIL') =>
    (
      await apiClient.post(
        '/v1/me/reauth/password',
        { password, purpose },
        { _skipAuthRefresh: true },
      )
    ).data.data,
  startKakaoLink: async (reauthProof) => {
    const url = new URL(kakaoAuthorizeUrl())
    url.pathname = url.pathname.replace(
      '/auth/kakao/authorize',
      '/me/login-methods/kakao/authorization',
    )
    return (await apiClient.post(url.toString(), { reauthProof })).data.data
  },
  finishKakaoLink: async (linkProof, key) =>
    (
      await apiClient.post(
        '/v1/me/login-methods/kakao',
        { linkProof },
        { headers: { 'Idempotency-Key': key } },
      )
    ).data.data,
  sendEmailChange: async (newEmail, reauthProof) =>
    (await apiClient.post('/v1/me/email-changes', { newEmail, reauthProof })).data.data,
  verifyEmailChange: async (verificationId, code) =>
    (await apiClient.post('/v1/me/email-changes/verify', { verificationId, code })).data.data,
  updateEmail: async (emailChangeProof) =>
    (await apiClient.patch('/v1/me/email', { emailChangeProof })).data.data,
  credits: async (signal) => (await apiClient.get('/v1/me/ai/credits', { signal })).data.data,
  reviewSummary: async (signal) =>
    (await apiClient.get('/v1/me/wiki/review-summary', { signal })).data.data,
  transactions: async (cursor, signal) =>
    (
      await apiClient.get('/v1/me/ai/credit-transactions', {
        params: { cursor, limit: 20 },
        signal,
      })
    ).data.data,
  submissions: async (cursor, signal, status) =>
    (
      await apiClient.get('/v1/me/wiki/submissions', {
        params: { status, cursor, limit: 20 },
        signal,
      })
    ).data.data,
  drafts: async (cursor, signal) =>
    (await apiClient.get('/v1/me/wiki/drafts', { params: { cursor, limit: 20 }, signal })).data
      .data,
  submission: async (id, signal) =>
    (await apiClient.get(`/v1/wiki/submissions/${encodeURIComponent(id)}`, { signal })).data.data,
  book: async (id, signal) =>
    (await apiClient.get(`/v1/books/${encodeURIComponent(id)}`, { signal })).data.data,
  terms: async (signal) => (await apiClient.get('/v1/terms', { signal })).data.data,
  term: async (id, signal) =>
    (await apiClient.get(`/v1/terms/${encodeURIComponent(id)}`, { signal })).data.data,
  logout: async () => {
    await apiClient.post('/v1/auth/logout')
  },
}
