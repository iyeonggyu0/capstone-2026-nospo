/** 현재 진도에서 공개된 최신 프로필의 역할로 인물을 정렬한다. */
export const sortCharactersByRole = (items, position) => {
  const rank = (item) => {
    const profile = (item.profiles ?? [])
      .filter(
        ({ revealAt }) =>
          !revealAt || (revealAt.unit === position.unit && revealAt.value <= position.value),
      )
      .slice()
      .sort((a, b) => (b.revealAt?.value ?? 0) - (a.revealAt?.value ?? 0))[0]
    const role = profile?.role?.trim() ?? ''
    if (role.includes('주인공')) return 0
    if (role.includes('주연')) return 1
    if (role.includes('조연')) return 2
    return 3
  }
  return items
    .slice()
    .sort((a, b) => rank(a) - rank(b) || (a.name ?? '').localeCompare(b.name ?? '', 'ko'))
}
