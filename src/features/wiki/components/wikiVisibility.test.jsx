import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { WikiPersonDetail } from './WikiPersonDetail'
import { WikiOrganizationDetail } from './WikiOrganizationDetail'

it('인물과 단체에 현재 진도와 단위가 다른 항목은 표시하지 않는다', () => {
  const position = { unit: 'EPISODE', value: 10 }
  const point = (unit, value) => ({ unit, value })
  const person = renderToStaticMarkup(
    <WikiPersonDetail
      position={position}
      entity={{
        name: '인물',
        profiles: [{ name: '숨긴 이름', revealAt: point('PAGE', 1) }],
        entries: [
          { entryId: '1', type: 'EVENT', title: '공개 행적', revealAt: point('EPISODE', 10) },
          { entryId: '2', type: 'EVENT', title: '다른 단위 행적', revealAt: point('PAGE', 1) },
          { entryId: '3', type: 'EVENT', title: '미래 행적', revealAt: point('EPISODE', 11) },
        ],
      }}
    />,
  )
  expect(person).toContain('공개 행적')
  expect(person).not.toContain('다른 단위 행적')
  expect(person).not.toContain('미래 행적')
  expect(person).not.toContain('숨긴 이름')

  const organization = renderToStaticMarkup(
    <WikiOrganizationDetail
      position={position}
      entity={{
        entityId: 'g',
        name: '단체',
        members: [
          {
            relationId: '1',
            from: { id: 'g' },
            to: { name: '공개 구성원' },
            revealAt: point('EPISODE', 10),
          },
          {
            relationId: '2',
            from: { id: 'g' },
            to: { name: '숨긴 구성원' },
            revealAt: point('PAGE', 1),
          },
        ],
      }}
    />,
  )
  expect(organization).toContain('공개 구성원')
  expect(organization).not.toContain('숨긴 구성원')
})
