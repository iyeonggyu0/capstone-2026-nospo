/** 입력을 검증하고 초안에 안전하게 순차 적용할 작업 목록을 만든다. */
export const planWikiImport = (draft, input) => {
  if (draft.status !== 'DRAFT') throw new Error('편집 가능한 초안만 사용할 수 있습니다.')
  if (!Array.isArray(input) || !input.length)
    throw new Error('한 개 이상의 항목을 배열로 입력해 주세요.')
  const tasks = []
  const seen = new Set()
  const point = (at, min = 0) => {
    if (!Number.isInteger(at) || at < min || at > draft.position.value)
      throw new Error(`공개 지점은 ${min}부터 ${draft.position.value}까지의 정수여야 합니다.`)
    return { unit: draft.position.unit, value: at }
  }
  for (const item of input) {
    if (
      !item ||
      !['character', 'organization'].includes(item.type) ||
      typeof item.name !== 'string' ||
      !item.name.trim()
    )
      throw new Error('각 항목에 type(character 또는 organization)과 name을 입력해 주세요.')
    const kind = item.type === 'character' ? 'characters' : 'organizations'
    const name = item.name.trim()
    const key = `${kind}:${name}`
    if (seen.has(key)) throw new Error(`${name}: 입력에 같은 이름이 중복됩니다.`)
    seen.add(key)
    const matches = (draft[kind] ?? []).filter((entity) =>
      entity.profiles?.some((profile) => profile.name === name),
    )
    if (matches.length > 1)
      throw new Error(`${name}: 같은 이름의 대상이 여러 개라 식별할 수 없습니다.`)
    const existing = matches[0]
    const first = existing?.firstRevealAt?.value ?? item.at
    point(first)
    const base = existing?.profiles?.slice().sort((a, b) => a.revealAt.value - b.revealAt.value)[0]
    if (
      (item.profiles != null && !Array.isArray(item.profiles)) ||
      (item.events != null && !Array.isArray(item.events))
    )
      throw new Error(`${name}: profiles와 events는 배열이어야 합니다.`)
    const profile = (value, at) => ({
      name,
      description: value.description ?? '',
      imageAssetId: value.imageAssetId ?? null,
      revealAt: point(at, first),
      ...(kind === 'characters'
        ? {
            role: value.role ?? null,
            gender: value.gender ?? null,
            personality: value.personality ?? null,
            age: value.age ?? null,
            importance: value.importance ?? null,
          }
        : {}),
    })
    let previous = profile(existing ? base : item, first)
    let lastAt = first
    if (!existing)
      tasks.push({
        key,
        kind,
        type: 'create',
        label: `${name} 기본 정보`,
        body: { firstRevealAt: point(first), profile: previous },
      })
    for (const update of item.profiles ?? []) {
      if (!update || typeof update !== 'object')
        throw new Error(`${name}: 프로필 형식을 확인해 주세요.`)
      if (!Number.isInteger(update.at) || update.at <= lastAt)
        throw new Error(`${name}: 추가 프로필은 최초 지점 이후에 오름차순으로 입력해 주세요.`)
      lastAt = update.at
      const earlier = existing?.profiles
        ?.filter((p) => p.revealAt?.value < update.at)
        .sort((a, b) => b.revealAt.value - a.revealAt.value)[0]
      if (earlier && earlier.revealAt.value > previous.revealAt.value)
        previous = profile(earlier, earlier.revealAt.value)
      const next = profile({ ...previous, ...update }, update.at)
      const old = existing?.profiles?.find((p) => p.revealAt?.value === update.at)
      if (old) {
        if (JSON.stringify(profile(old, update.at)) !== JSON.stringify(next))
          throw new Error(`${name}: ${update.at} 지점에 다른 프로필이 이미 있습니다.`)
      } else if (
        tasks.some((task) => task.key === key && task.body?.revealAt?.value === update.at)
      ) {
        throw new Error(`${name}: ${update.at} 지점 프로필이 중복됩니다.`)
      } else
        tasks.push({ key, kind, type: 'profile', label: `${name} ${update.at} 프로필`, body: next })
      previous = next
    }
    for (const event of item.events ?? []) {
      if (
        typeof event?.content !== 'string' ||
        !event.content.trim() ||
        event.content.trim().length > 200
      )
        throw new Error(`${name}: 행적은 1~200자로 입력해 주세요.`)
      const text = event.content.trim()
      const revealAt = point(event.at, first)
      if (
        existing?.entries?.some(
          (entry) =>
            entry.type === 'EVENT' && entry.revealAt?.value === event.at && entry.title === text,
        )
      )
        continue
      if (
        tasks.some(
          (task) =>
            task.key === key &&
            task.type === 'event' &&
            task.body.revealAt.value === event.at &&
            task.body.title === text,
        )
      )
        throw new Error(`${name}: 같은 행적이 중복됩니다.`)
      tasks.push({
        key,
        kind,
        type: 'event',
        label: `${name} ${event.at} 행적`,
        body: { type: 'EVENT', title: text, content: text, revealAt, sourcePosition: revealAt },
      })
    }
    if (existing)
      tasks
        .filter((task) => task.key === key)
        .forEach((task) => {
          task.entityId = existing.entityId
        })
  }
  return tasks
}
