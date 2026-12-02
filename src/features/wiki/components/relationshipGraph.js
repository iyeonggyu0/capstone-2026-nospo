/** 현재 진도에서 공개된 인물과 관계를 그래프 데이터로 변환한다. */
export const makeRelationshipGraph = (people, position) => {
  const byId = new Map(people.map((person) => [String(person.entityId), person]))
  const unique = new Map()
  people.forEach((person) =>
    (person.relations ?? []).forEach((relation) => {
      if (
        relation.revealAt?.value != null &&
        (relation.revealAt.unit !== position.unit || relation.revealAt.value > position.value)
      )
        return
      const source = String(relation.from?.id ?? '')
      const target = String(relation.to?.id ?? '')
      if (!byId.has(source) || !byId.has(target) || source === target) return
      const key = relation.relationId ?? `${[source, target].sort().join(':')}:${relation.type}`
      if (!unique.has(key))
        unique.set(key, { source, target, type: relation.type, id: String(key) })
    }),
  )
  return { people, relations: [...unique.values()] }
}
