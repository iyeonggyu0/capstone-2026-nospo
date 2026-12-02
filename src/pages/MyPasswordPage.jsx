import { Navigate, useLocation } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'

/** 이전 비밀번호 변경 주소를 기존 이메일 인증 재설정 화면으로 연결한다. */
const MyPasswordPage = () => {
  const { search } = useLocation()
  const preview = import.meta.env.DEV && new URLSearchParams(search).has('preview')
  return (
    <Navigate
      to={`${ROUTES.AUTH_PASSWORD_RESET}?from=profile${preview ? '&preview' : ''}`}
      replace
    />
  )
}

export default MyPasswordPage
