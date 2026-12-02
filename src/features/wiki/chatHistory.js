/** 모든 메시지의 적용 지점을 확인할 수 있는 대화만 이어서 사용한다. */
export const isChatHistorySafe = (messages, position) =>
  Number.isFinite(position?.value) &&
  !!position?.unit &&
  messages.length > 0 &&
  messages.every((message) => {
    const applied = message.appliedPosition
    return (
      applied?.unit === position.unit &&
      Number.isFinite(applied?.value) &&
      applied.value <= position.value
    )
  })
