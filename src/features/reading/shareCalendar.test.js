import { afterEach, expect, it, vi } from 'vitest'
import { createCalendarImage, shareCalendar } from './shareCalendar'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('선택한 달의 독서 기록을 이미지로 그리고 지원 기기에서 파일을 공유한다', async () => {
  const ctx = { fillRect: vi.fn(), fillText: vi.fn() }
  const blob = new Blob(['png'], { type: 'image/png' })
  const canvas = { getContext: () => ctx, toBlob: (callback) => callback(blob) }
  vi.stubGlobal('document', { createElement: () => canvas })
  const share = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { canShare: () => true, share })
  vi.stubGlobal(
    'File',
    class extends Blob {
      constructor(parts, name, options) {
        super(parts, options)
        this.name = name
      }
    },
  )
  await expect(
    createCalendarImage('2026-12', [{ date: '2026-12-01', pages: 20, episodes: 10 }]),
  ).resolves.toBe(blob)
  expect(ctx.fillText).toHaveBeenCalledWith('2026년 12월 독서 기록', 390, 60)
  await shareCalendar('2026-12', [])
  expect(share.mock.calls[0][0].files[0].name).toBe('NOSPO-독서기록-2026-12.png')
})

it('이미지 공유를 지원하지 않으면 다운로드하고 URL을 해제한다', async () => {
  vi.useFakeTimers()
  const ctx = { fillRect: vi.fn(), fillText: vi.fn() }
  const blob = new Blob(['png'], { type: 'image/png' })
  const click = vi.fn()
  vi.stubGlobal('document', {
    createElement: (name) =>
      name === 'canvas'
        ? { getContext: () => ctx, toBlob: (callback) => callback(blob) }
        : { click },
  })
  vi.stubGlobal('navigator', {})
  vi.stubGlobal(
    'File',
    class extends Blob {
      constructor(parts, name, options) {
        super(parts, options)
        this.name = name
      }
    },
  )
  const revokeObjectURL = vi.fn()
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:test', revokeObjectURL })
  await shareCalendar('2026-12', [])
  expect(click).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(1000)
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:test')
})
