import { expect, it } from 'vitest'
import { sortCharactersByRole } from './sortCharacters'

it('현재 진도에 공개된 역할로 주인공·주연·조연 순서와 미분류 순서를 정한다', () => {
  const point = (value) => ({ unit: 'EPISODE', value })
  const items = [
    {
      name: '가',
      profiles: [
        { role: '조연', revealAt: point(1) },
        { role: '주인공', revealAt: point(40) },
      ],
    },
    { name: '나', profiles: [{ role: '주연', revealAt: point(3) }] },
    { name: '다', profiles: [{ role: '주인공', revealAt: point(2) }] },
    { name: '라', profiles: [] },
  ]
  expect(sortCharactersByRole(items, point(32)).map(({ name }) => name)).toEqual([
    '다',
    '나',
    '가',
    '라',
  ])
})
