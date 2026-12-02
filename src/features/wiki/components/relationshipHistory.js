/** 현재 진도 이하인 저장 결과를 생성 시각이 최신인 순서로 정렬한다. */
export const availableRelationshipHistory = (history, position) =>
  history
    .filter(
      (item) =>
        item.graphId &&
        item.generatedPosition?.unit === position?.unit &&
        Number.isFinite(item.generatedPosition?.value) &&
        item.generatedPosition.value <= position.value &&
        item.createdAt &&
        Number.isFinite(Date.parse(item.createdAt)),
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

/** AI 결과를 관계도 렌더링에 사용하는 형태로 변환한다. */
export const graphResultToModel = (result) => {
  const people = (result.nodes ?? []).map((node) => ({ ...node, entityId: String(node.id) }))
  const ids = new Set(people.map((person) => person.entityId))
  const relations = (result.edges ?? [])
    .filter(
      (edge) => ids.has(String(edge.from)) && ids.has(String(edge.to)) && edge.from !== edge.to,
    )
    .map((edge) => ({
      id: String(edge.id),
      source: String(edge.from),
      target: String(edge.to),
      type: edge.type,
    }))
  return { people, relations }
}

/** 서로 다른 연결 상대가 가장 많은 인물만 강조한다. */
export const prominentPeople = ({ people, relations }) => {
  const neighbors = new Map(people.map((person) => [String(person.entityId), new Set()]))
  relations.forEach(({ source, target }) => {
    neighbors.get(source)?.add(target)
    neighbors.get(target)?.add(source)
  })
  const counts = [...neighbors.values()].map((items) => items.size)
  const max = Math.max(0, ...counts)
  return max > 1 && counts.some((count) => count < max)
    ? new Set([...neighbors].filter(([, items]) => items.size === max).map(([id]) => id))
    : new Set()
}
