/** 서버 제목이 없을 때 첫 사용자 질문의 첫 줄을 제목으로 사용한다. */
export const questionTitle = (messages) => {
  const first = messages.find((message) => message.role?.toUpperCase() === 'USER')
  const line = first?.content
    ?.split(/\r?\n/)
    .find((part) => part.trim())
    ?.trim()
  if (!line) return 'AI 질문'
  const characters = Array.from(line)
  return characters.length > 28 ? `${characters.slice(0, 28).join('')}…` : line
}
