import { afterEach, expect, it, vi } from 'vitest'
import { clearKakaoSignup, readKakaoSignup, saveKakaoSignup } from './kakaoSignup'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('가입 증명은 유효기간에만 복원하고 완료 후 제거한다', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-02T00:00:00Z'))
  const values = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  })
  saveKakaoSignup('proof', '2026-12-02T00:15:00Z')
  expect(readKakaoSignup()?.signupProof).toBe('proof')
  vi.advanceTimersByTime(15 * 60 * 1000)
  expect(readKakaoSignup()).toBeNull()
  saveKakaoSignup('proof', '2026-12-02T01:00:00Z')
  clearKakaoSignup()
  expect(readKakaoSignup()).toBeNull()
})
