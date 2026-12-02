import { useEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronDown, faPaperPlane } from '@fortawesome/free-solid-svg-icons'
import { faMessage } from '@fortawesome/free-regular-svg-icons'
import { questionTitle } from './chatTitle'

/** 답변의 간단한 마크다운과 출처 식별자를 읽기 좋게 표시한다. */
const ChatAnswer = ({ content = '' }) => {
  const lines = content
    .replace(/\s*\[[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\]/gi, '')
    .split('\n')
  const inline = (text) =>
    text
      .split(/(\*\*[^*]+\*\*)/g)
      .map((part, index) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={index}>{part.slice(2, -2)}</strong>
        ) : (
          part
        ),
      )

  return (
    <div className="wiki-chat-answer">
      {lines.map((line, index) => {
        if (!line.trim()) return null
        const heading = line.match(/^#{1,6}\s+(.+)/)
        if (heading)
          return (
            <p className="wiki-chat-answer-heading" key={index}>
              {inline(heading[1])}
            </p>
          )
        const item = line.match(/^\s*[-*]\s+(.+)/)
        if (item)
          return (
            <p className="wiki-chat-answer-item" key={index}>
              {inline(item[1])}
            </p>
          )
        return <p key={index}>{inline(line)}</p>
      })}
    </div>
  )
}

/** 위키 화면 위에서 질문 입력과 대화 내용을 표시한다. */
export const WikiChat = ({
  mode,
  onOpen,
  onModeChange,
  messages,
  title,
  question,
  onQuestionChange,
  onSubmit,
  busy,
  loading,
  onNewChat,
  error,
  retryable,
  onRetry,
}) => {
  const messageList = useRef(null)
  const input = useRef(null)
  const container = useRef(null)
  useEffect(() => {
    if (mode === 'conversation' && messageList.current)
      messageList.current.scrollTop = messageList.current.scrollHeight
  }, [mode, messages, busy, loading, error])
  useEffect(() => {
    if (mode === 'compose') input.current?.focus()
  }, [mode])
  useEffect(() => {
    if (mode !== 'compose') return undefined
    const dismiss = (event) => {
      if (!container.current?.contains(event.target)) onModeChange('closed')
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [mode, onModeChange])

  return (
    <div className="wiki-chat-anchor">
      <section ref={container} className={`wiki-chat is-${mode}`} aria-label="AI 질문">
        {mode === 'closed' ? (
          <button
            type="button"
            className="wiki-chat-launcher"
            aria-label="AI 질문 열기"
            onClick={onOpen}
          >
            <FontAwesomeIcon icon={faMessage} aria-hidden="true" />
          </button>
        ) : (
          <>
            {mode === 'conversation' && (
              <>
                <header className="wiki-chat-header">
                  <h2 title={title || questionTitle(messages)}>
                    {title || questionTitle(messages)}
                  </h2>
                  <button
                    type="button"
                    className="wiki-chat-new"
                    onClick={onNewChat}
                    disabled={busy || retryable}
                  >
                    새 채팅
                  </button>
                  <button
                    type="button"
                    aria-label="대화 접기"
                    onClick={() => onModeChange('closed')}
                  >
                    <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" />
                  </button>
                </header>
                <div ref={messageList} className="wiki-chat-messages" aria-live="polite">
                  {loading && (
                    <div
                      className="wiki-chat-skeleton"
                      role="status"
                      aria-label="대화를 불러오고 있어요"
                    >
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                  {messages.map((message, index) => (
                    <div
                      key={message.messageId ?? index}
                      className={`wiki-chat-message ${message.role?.toUpperCase() === 'USER' ? 'is-user' : 'is-assistant'}`}
                    >
                      {message.role?.toUpperCase() === 'USER' ? (
                        message.content
                      ) : (
                        <ChatAnswer content={message.content} />
                      )}
                    </div>
                  ))}
                  {busy && !loading && (
                    <div
                      className="wiki-chat-message is-assistant"
                      role="status"
                      aria-label="답변을 생각하고 있어요"
                    >
                      <span className="wiki-chat-thinking" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                    </div>
                  )}
                  {error && (
                    <div className="wiki-chat-message is-error" role="alert">
                      {error}
                      {retryable && (
                        <button type="button" className="wiki-chat-retry" onClick={onRetry}>
                          다시 확인
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
            <form className="wiki-chat-input" onSubmit={onSubmit}>
              <button
                type="button"
                className="wiki-chat-icon"
                aria-label="AI 질문 닫기"
                onClick={() => onModeChange('closed')}
              >
                <FontAwesomeIcon icon={faMessage} aria-hidden="true" />
              </button>
              <input
                ref={input}
                aria-label="궁금한 내용을 입력해 보세요. 답변 성공 시 토큰 1개 차감"
                placeholder="궁금한 내용을 입력해 보세요."
                value={question}
                disabled={loading}
                onChange={(event) => onQuestionChange(event.target.value)}
              />
              {mode === 'compose' && (
                <span className="wiki-chat-cost" title="답변 성공 시 토큰 1개가 차감돼요.">
                  1토큰 소모
                </span>
              )}
              <button
                type="submit"
                aria-label="질문 보내기"
                disabled={busy || retryable || !question.trim()}
              >
                <FontAwesomeIcon icon={faPaperPlane} aria-hidden="true" />
              </button>
            </form>
            {mode === 'compose' && loading && (
              <div className="wiki-chat-compose-loading" role="status">
                대화를 불러오고 있어요
              </div>
            )}
            {mode === 'compose' && error && (
              <p className="wiki-chat-compose-error" role="alert">
                {error}
                {retryable && (
                  <button type="button" className="wiki-chat-retry" onClick={onRetry}>
                    다시 확인
                  </button>
                )}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  )
}
