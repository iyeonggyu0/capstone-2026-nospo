import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  restoreSession: vi.fn(),
  getState: vi.fn(),
  exchange: vi.fn(),
  finish: vi.fn(),
}))
vi.mock('./api/auth', () => ({ authApi: { kakaoExchange: mocks.exchange } }))
vi.mock('./store', () => ({ useAuth: { getState: mocks.getState } }))
vi.mock('@/features/my', () => ({ myApi: { finishKakaoLink: mocks.finish } }))
import { completeKakaoLink } from './kakaoLinkFlow'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.restoreSession.mockResolvedValue(undefined)
  mocks.getState.mockReturnValue({
    restoreSession: mocks.restoreSession,
    status: 'authenticated',
    member: { memberId: 'member' },
  })
})

it('동일 회원의 세션으로 교환하고 동일 요청 키로 연결을 확정한다', async () => {
  mocks.exchange.mockResolvedValue({ result: 'LINK_READY', linkProof: 'proof' })
  const onProof = vi.fn()
  await completeKakaoLink('code', { memberId: 'member', key: 'key' }, onProof)
  expect(mocks.exchange).toHaveBeenCalledWith('code', true)
  expect(onProof).toHaveBeenCalledWith({ proof: 'proof', key: 'key' })
  expect(mocks.finish).toHaveBeenCalledWith('proof', 'key')
})

it('다른 계정으로 복원되면 교환과 연결을 진행하지 않는다', async () => {
  await expect(
    completeKakaoLink('code', { memberId: 'other', key: 'key' }, vi.fn()),
  ).rejects.toThrow('SESSION_MISMATCH')
  expect(mocks.exchange).not.toHaveBeenCalled()
  expect(mocks.finish).not.toHaveBeenCalled()
})
