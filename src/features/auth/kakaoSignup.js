const KEY = 'nospo:kakao-signup'

/** 이메일 인증 링크를 다른 탭에서 열어도 제한 시간 내 가입을 이어간다. */
export const saveKakaoSignup = (signupProof, expiresAt) =>
  localStorage.setItem(KEY, JSON.stringify({ signupProof, expiresAt }))

export const readKakaoSignup = () => {
  try {
    const value = JSON.parse(localStorage.getItem(KEY))
    if (value?.signupProof && Date.parse(value.expiresAt) > Date.now()) return value
    localStorage.removeItem(KEY)
  } catch {
    localStorage.removeItem(KEY)
  }
  return null
}

export const clearKakaoSignup = () => localStorage.removeItem(KEY)
