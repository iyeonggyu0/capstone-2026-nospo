const KEY = 'nospo:signup-draft'

export const readSignupDraft = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

export const saveSignupDraft = (nickname, phone) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ nickname, phone }))
  } catch {
    // 저장 공간을 사용할 수 없는 환경에서도 회원가입은 계속할 수 있다.
  }
}

export const clearSignupDraft = () => {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // 저장 공간을 사용할 수 없는 경우 무시한다.
  }
}

export const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 3) return digits
  if (digits.length <= 7) return `${digits.slice(0, 3)} - ${digits.slice(3)}`
  return `${digits.slice(0, 3)} - ${digits.slice(3, 7)} - ${digits.slice(7)}`
}
