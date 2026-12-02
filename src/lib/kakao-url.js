/** 카카오 인증은 쿠키가 설정되는 백엔드 주소로 직접 요청한다. */
export const kakaoAuthorizeUrl = () => {
  const origin = import.meta.env.DEV
    ? import.meta.env.VITE_API_DEVELOPMENT_URL || 'http://localhost:8080'
    : import.meta.env.VITE_API_PRODUCTION_URL || window.location.origin
  const url = new URL(origin, window.location.origin)
  const base = url.pathname.replace(/\/$/, '')
  url.pathname = `${base.endsWith('/api') ? base : `${base}/api`}/v1/auth/kakao/authorize`
  return url.toString()
}
