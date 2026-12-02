import { describe, expect, it } from 'vitest'
import { makeRelationshipGraph } from './relationshipGraph'

describe('makeRelationshipGraph', () => {
  it('현재 진도에 공개된 인물 사이의 관계만 중복 없이 표시한다', () => {
    const relation = { relationId: 'r1', from: { id: '1' }, to: { id: '2' }, type: 'FRIENDLY' }
    const people = [
      {
        entityId: '1',
        relations: [
          relation,
          {
            relationId: 'future',
            from: { id: '1' },
            to: { id: '2' },
            revealAt: { unit: 'EPISODE', value: 33 },
          },
          { relationId: 'hidden', from: { id: '1' }, to: { id: '3' } },
        ],
      },
      { entityId: '2', relations: [relation] },
    ]
    expect(makeRelationshipGraph(people, { unit: 'EPISODE', value: 32 }).relations).toEqual([
      { id: 'r1', source: '1', target: '2', type: 'FRIENDLY' },
    ])
  })
})
