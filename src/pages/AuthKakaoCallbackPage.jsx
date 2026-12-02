import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { authApi, useAuth } from '@/features/auth'
import { saveKakaoSignup } from '@/features/auth/kakaoSignup'
import { clearKakaoLink, readKakaoLink } from '@/features/auth/kakaoLink'
import { completeKakaoLink } from '@/features/auth/kakaoLinkFlow'
import { myApi } from '@/features/my'

let pendingCode
let pendingExchange
let pendingLink

/** 일회용 교환 코드를 주소에서 제거하고 인증 결과를 처리한다. */
const AuthKakaoCallbackPage = () => {
  const navigate = useNavigate()
  const setSession = useAuth((state) => state.setSession)
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(false)
  const callback = useRef(null)
  const [flow] = useState(readKakaoLink)
  const finishLink = async () => {
    await myApi.finishKakaoLink(pendingLink.proof, pendingLink.key)
    clearKakaoLink()
    pendingLink = null
    await queryClient.invalidateQueries({ queryKey: ['my', 'member'] })
    navigate(ROUTES.MY_PROFILE, { replace: true, state: { kakaoLinked: true } })
  }
  useEffect(() => {
    let active = true
    const url = new URL(window.location.href)
    const code = url.searchParams.get('exchangeCode') ?? callback.current?.code
    const failure = url.searchParams.get('error') ?? callback.current?.failure
    callback.current = { code, failure }
    if (code || failure) {
      url.searchParams.delete('exchangeCode')
      url.searchParams.delete('error')
      window.history.replaceState(
        window.history.state,
        '',
        `${url.pathname}${url.search}${url.hash}`,
      )
    }
    if (failure) {
      if (flow) clearKakaoLink()
      setError(
        failure === 'KAKAO_AUTH_CANCELLED'
          ? '카카오 로그인이 취소됐어요.'
          : '카카오 인증에 실패했어요.',
      )
    } else if (code) {
      if (pendingCode !== code) {
        pendingCode = code
        pendingLink = null
        pendingExchange = (async () => {
          if (flow) {
            await completeKakaoLink(code, flow, (value) => {
              pendingLink = value
            })
            return { result: 'LINKED' }
          }
          return authApi.kakaoExchange(code)
        })()
      }
      pendingExchange
        .then((result) => {
          if (!active) return
          if (result.result === 'LINKED') {
            clearKakaoLink()
            pendingLink = null
            void queryClient.invalidateQueries({ queryKey: ['my', 'member'] })
            navigate(ROUTES.MY_PROFILE, { replace: true, state: { kakaoLinked: true } })
          } else if (result.result === 'LOGIN_SUCCESS') {
            setSession(result.auth)
            const destinations = [ROUTES.HOME, ROUTES.WIKI, ROUTES.READING, ROUTES.MY]
            const path = result.returnPath === '/shelf' ? ROUTES.WIKI : result.returnPath
            navigate(destinations.includes(path) ? path : ROUTES.HOME, { replace: true })
          } else if (result.result === 'SIGNUP_REQUIRED') {
            saveKakaoSignup(result.signupProof, result.expiresAt)
            navigate(ROUTES.AUTH_SIGNUP, { replace: true })
          } else if (result.result === 'EXISTING_ACCOUNT') {
            setError('이미 가입된 이메일입니다. 기존 계정으로 로그인해 주세요.')
          } else setError('카카오 로그인 결과를 처리하지 못했어요.')
        })
        .catch(() => {
          if (active) {
            setRetry(Boolean(pendingLink))
            setError(
              flow
                ? '카카오 연결을 완료하지 못했어요.'
                : '카카오 로그인에 실패했어요. 다시 시도해 주세요.',
            )
          }
        })
    } else setError('카카오 인증 정보가 없어요. 다시 로그인해 주세요.')
    return () => {
      active = false
    }
  }, [flow, navigate, queryClient, setSession])
  return (
    <main className="p-5">
      {error ? (
        <p role="alert">
          {error}{' '}
          {retry && (
            <button
              type="button"
              className="text-teal-strong"
              onClick={async () => {
                setRetry(false)
                try {
                  await finishLink()
                } catch {
                  setRetry(true)
                  setError('카카오 연결을 완료하지 못했어요. 다시 시도해 주세요.')
                }
              }}
            >
              연결 다시 확인
            </button>
          )}{' '}
          <Link
            className="text-teal-strong"
            to={flow ? ROUTES.MY_PROFILE : ROUTES.AUTH_LOGIN}
            onClick={() => {
              if (flow) {
                clearKakaoLink()
                pendingLink = null
              }
            }}
          >
            {flow ? '내 정보로 돌아가기' : '로그인으로 돌아가기'}
          </Link>
        </p>
      ) : (
        <p role="status">카카오 로그인 확인 중이에요.</p>
      )}
    </main>
  )
}

export default AuthKakaoCallbackPage
