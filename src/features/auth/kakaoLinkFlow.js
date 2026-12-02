import { authApi } from './api/auth'
import { useAuth } from './store'
import { myApi } from '@/features/my'

/** 인증 이동 후 시작한 회원의 세션으로만 연결 증명을 교환하고 확정한다. */
export const completeKakaoLink = async (code, flow, onProof) => {
  await useAuth.getState().restoreSession()
  const session = useAuth.getState()
  if (session.status !== 'authenticated' || session.member?.memberId !== flow.memberId)
    throw new Error('SESSION_MISMATCH')
  const result = await authApi.kakaoExchange(code, true)
  if (result.result !== 'LINK_READY' || !result.linkProof) throw new Error('INVALID_LINK_RESULT')
  onProof({ proof: result.linkProof, key: flow.key })
  await myApi.finishKakaoLink(result.linkProof, flow.key)
}
