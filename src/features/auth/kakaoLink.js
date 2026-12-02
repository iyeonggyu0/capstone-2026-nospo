const KEY = 'nospo:kakao-link'

/** 카카오 이동 후 같은 탭에서 시작 계정과 연결 요청 키를 확인한다. */
export const saveKakaoLink = (memberId) => {
  const flow = { memberId, key: crypto.randomUUID(), expiresAt: Date.now() + 10 * 60 * 1000 }
  sessionStorage.setItem(KEY, JSON.stringify(flow))
  return flow
}

export const readKakaoLink = () => {
  try {
    const flow = JSON.parse(sessionStorage.getItem(KEY))
    if (flow?.memberId && flow?.key && flow.expiresAt > Date.now()) return flow
    sessionStorage.removeItem(KEY)
  } catch {
    return null
  }
  return null
}

export const clearKakaoLink = () => sessionStorage.removeItem(KEY)
