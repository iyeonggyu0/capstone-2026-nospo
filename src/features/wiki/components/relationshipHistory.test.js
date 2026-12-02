import { describe, expect, it } from 'vitest'
import { availableRelationshipHistory, graphResultToModel } from './relationshipHistory'

describe('관계도 기록', () => {
  it('미래 진도와 다른 단위를 제외하고 생성 시각이 최신인 순서로 반환한다', () => {
    const history = [
      {
        graphId: 'old',
        generatedPosition: { unit: 'EPISODE', value: 30 },
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        graphId: 'new',
        generatedPosition: { unit: 'EPISODE', value: 10 },
        createdAt: '2026-01-03T00:00:00Z',
      },
      {
        graphId: 'future',
        generatedPosition: { unit: 'EPISODE', value: 33 },
        createdAt: '2026-01-04T00:00:00Z',
      },
      {
        graphId: 'page',
        generatedPosition: { unit: 'PAGE', value: 1 },
        createdAt: '2026-01-05T00:00:00Z',
      },
    ]
    expect(
      availableRelationshipHistory(history, { unit: 'EPISODE', value: 32 }).map(
        (item) => item.graphId,
      ),
    ).toEqual(['new', 'old'])
  })
  it('결과에 없는 인물을 가리키는 연결을 표시하지 않는다', () => {
    const graph = graphResultToModel({
      nodes: [
        { id: 'a', name: '가' },
        { id: 'b', name: '나' },
      ],
      edges: [
        { id: 'r', from: 'a', to: 'b', type: 'FRIENDLY' },
        { id: 'hidden', from: 'a', to: 'c' },
      ],
    })
    expect(graph.relations).toEqual([{ id: 'r', source: 'a', target: 'b', type: 'FRIENDLY' }])
  })
})
