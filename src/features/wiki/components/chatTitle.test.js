import { expect, it } from 'vitest'
import { questionTitle } from './chatTitle'

it('서버 제목이 없으면 첫 사용자 질문의 첫 줄만 길이를 제한해 사용한다', () => {
  expect(questionTitle([])).toBe('AI 질문')
  expect(
    questionTitle([
      { role: 'ASSISTANT', content: '답변' },
      { role: 'user', content: '  첫 질문\n다음 줄' },
    ]),
  ).toBe('첫 질문')
  expect(questionTitle([{ role: 'USER', content: '가'.repeat(30) }])).toBe(`${'가'.repeat(28)}…`)
})
