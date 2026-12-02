import { it, expect } from 'vitest'
import { prominentPeople } from './relationshipHistory'

it('중복 관계를 제외한 연결 상대가 가장 많은 인물을 강조한다', () => {
  const people = ['a', 'b', 'c'].map((entityId) => ({ entityId }))
  const relations = [
    { source: 'a', target: 'b' },
    { source: 'b', target: 'a' },
    { source: 'a', target: 'c' },
  ]
  expect([...prominentPeople({ people, relations })]).toEqual(['a'])
  expect([...prominentPeople({ people, relations: [] })]).toEqual([])
})
