import { afterEach, expect, it, vi } from 'vitest'
import { clearKakaoLink, readKakaoLink, saveKakaoLink } from './kakaoLink'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('연결 흐름은 시작 계정과 요청 키를 탭에 보관하고 만료 후 제거한다', () => {
  vi.useFakeTimers()
  const values = new Map()
  vi.stubGlobal('sessionStorage', {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  })
  vi.stubGlobal('crypto', { randomUUID: () => 'request-key' })
  expect(saveKakaoLink('member')).toMatchObject({ memberId: 'member', key: 'request-key' })
  expect(readKakaoLink()?.memberId).toBe('member')
  vi.advanceTimersByTime(10 * 60 * 1000)
  expect(readKakaoLink()).toBeNull()
  saveKakaoLink('member')
  clearKakaoLink()
  expect(readKakaoLink()).toBeNull()
})
