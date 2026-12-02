import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { WikiChat } from './WikiChat'

const base = {
  onOpen: () => {},
  onModeChange: () => {},
  messages: [],
  title: '',
  question: '',
  onQuestionChange: () => {},
  onSubmit: () => {},
  busy: false,
  error: '',
}

it('답변의 서식을 표시하고 출처 UUID는 숨기며 사용자 입력은 그대로 둔다', () => {
  const citation = '[d8b855bc-2b4e-4f5d-8969-c02dcef1df82]'
  const html = renderToStaticMarkup(
    <WikiChat
      {...base}
      mode="conversation"
      messages={[
        { role: 'USER', content: `**질문** ${citation}` },
        { role: 'ASSISTANT', content: `소개\n\n### 등장인물\n- **서호윤** — 주인공 ${citation}` },
      ]}
    />,
  )
  expect(html).toContain('<strong>서호윤</strong>')
  expect(html).toContain('wiki-chat-answer-heading')
  expect(html).toContain('wiki-chat-answer-item')
  expect(html.match(/d8b855bc-2b4e-4f5d-8969-c02dcef1df82/g)).toHaveLength(1)
  expect(html).toContain('**질문**')
})

it('닫힌 상태, 가로 입력 상태, 대화 상태를 각각 표시한다', () => {
  expect(renderToStaticMarkup(<WikiChat {...base} mode="closed" />)).toContain('AI 질문 열기')
  const composer = renderToStaticMarkup(<WikiChat {...base} mode="compose" />)
  expect(composer).toContain('궁금한 내용을 입력해 보세요.')
  expect(composer).toContain('1토큰 소모')
  expect(composer).toContain('data-prefix="far"')
  expect(composer).not.toContain('wiki-chat-messages')
  expect(
    renderToStaticMarkup(
      <WikiChat {...base} mode="compose" messages={[{ role: 'USER', content: '질문' }]} />,
    ),
  ).not.toContain('대화 보기')
  const conversation = renderToStaticMarkup(
    <WikiChat
      {...base}
      mode="conversation"
      title="서버 제목"
      messages={[{ role: 'USER', content: '질문' }]}
      busy
    />,
  )
  expect(conversation).toContain('서버 제목')
  expect(conversation).toContain('질문')
  expect(conversation).toContain('답변을 생각하고 있어요')
  expect(conversation).toContain('wiki-chat-thinking')
  expect(conversation).toContain('새 채팅')
  const loading = renderToStaticMarkup(<WikiChat {...base} mode="conversation" busy loading />)
  expect(loading).toContain('대화를 불러오고 있어요')
  expect(loading).not.toContain('답변을 생각하고 있어요')
  const failure = renderToStaticMarkup(
    <WikiChat {...base} mode="conversation" error="답변 생성에 실패했어요" />,
  )
  expect(failure).toContain('답변 생성에 실패했어요')
  const retry = renderToStaticMarkup(
    <WikiChat {...base} mode="conversation" error="다시 확인해 주세요" retryable />,
  )
  expect(retry).toContain('다시 확인')
})
