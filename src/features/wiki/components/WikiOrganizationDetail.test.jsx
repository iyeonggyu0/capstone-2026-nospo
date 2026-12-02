import { expect, it } from 'vitest'
import { isOrganizationRelation } from './organizationRelations'

it('현재 단체와 다른 단체 사이의 관계만 표시한다', () => {
  const from = { id: 'a', type: 'ORGANIZATION' }
  expect(isOrganizationRelation({ from, to: { id: 'b', type: 'ORGANIZATION' } }, 'a')).toBe(true)
  expect(isOrganizationRelation({ from, to: { id: 'p', type: 'CHARACTER' } }, 'a')).toBe(false)
  expect(isOrganizationRelation({ from, to: { id: 'b', type: 'ORGANIZATION' } }, 'c')).toBe(false)
})
