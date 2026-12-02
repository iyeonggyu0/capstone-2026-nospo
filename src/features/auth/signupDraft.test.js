import { afterEach, expect, it, vi } from 'vitest'
import { clearSignupDraft, formatPhone, readSignupDraft, saveSignupDraft } from './signupDraft'

afterEach(() => vi.unstubAllGlobals())

it('전화번호의 숫자만 사용해 입력 단계별로 표시한다', () => {
  expect(formatPhone('010')).toBe('010')
  expect(formatPhone('0101234')).toBe('010 - 1234')
  expect(formatPhone('01012345678')).toBe('010 - 1234 - 5678')
  expect(formatPhone('010 - 1234 - 567899')).toBe('010 - 1234 - 5678')
})

it('닉네임과 연락처만 저장하고 가입 후 지운다', () => {
  const storage = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  })
  saveSignupDraft('독자', '010 - 1234 - 5678')
  expect(readSignupDraft()).toEqual({ nickname: '독자', phone: '010 - 1234 - 5678' })
  clearSignupDraft()
  expect(readSignupDraft()).toEqual({})
})
