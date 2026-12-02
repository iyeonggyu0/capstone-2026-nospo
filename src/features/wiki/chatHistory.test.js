import { expect, it } from 'vitest'
import { isChatHistorySafe } from './chatHistory'

it('모든 메시지의 적용 지점이 현재 지점 이하여야 대화를 복원한다', () => {
  const position = { unit: 'EPISODE', value: 10 }
  const message = (unit, value) => ({ appliedPosition: { unit, value } })
  expect(isChatHistorySafe([message('EPISODE', 5), message('EPISODE', 10)], position)).toBe(true)
  expect(isChatHistorySafe([message('EPISODE', 11)], position)).toBe(false)
  expect(isChatHistorySafe([message('PAGE', 5)], position)).toBe(false)
  expect(isChatHistorySafe([message('EPISODE', 5), {}], position)).toBe(false)
  expect(isChatHistorySafe([message('EPISODE', 5)], undefined)).toBe(false)
  expect(isChatHistorySafe([], position)).toBe(false)
})
