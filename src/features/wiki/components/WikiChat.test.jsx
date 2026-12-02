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
