import { expect, it } from 'vitest'
import { planWikiImport, planWikiRelations } from './adminImport'

it('새 대상과 프로필·행적을 순서대로 만들고 범위 밖 입력을 거부한다', () => {
  const draft = {
    status: 'DRAFT',
    position: { unit: 'EPISODE', value: 100 },
    characters: [],
    organizations: [],
  }
  const input = [
    {
      type: 'character',
      name: '인물',
      at: 3,
      role: '조연',
      profiles: [{ at: 20, role: '주연' }],
      events: [{ at: 30, content: '사건' }],
    },
  ]
  const plan = planWikiImport(draft, input)
  expect(plan.map((task) => task.type)).toEqual(['create', 'profile', 'event'])
  expect(plan[1].body).toMatchObject({ role: '주연', revealAt: { unit: 'EPISODE', value: 20 } })
  expect(plan[2].body).toMatchObject({
    title: '사건',
    content: '사건',
    sourcePosition: { unit: 'EPISODE', value: 30 },
  })
  expect(() =>
    planWikiImport(draft, [{ ...input[0], events: [{ at: 101, content: '미래' }] }]),
  ).toThrow()
})

it('저장된 대상을 관계로 연결하고 중복·시점 오류를 검증하며 재시도한다', () => {
  const point = (value) => ({ unit: 'EPISODE', value })
  const draft = {
    status: 'DRAFT',
    position: point(100),
    characters: [
      { entityId: 'a', firstRevealAt: point(1), profiles: [{ name: '인물' }] },
      { entityId: 'b', firstRevealAt: point(5), profiles: [{ name: '친구' }] },
    ],
    organizations: [{ entityId: 'c', firstRevealAt: point(10), profiles: [{ name: '단체' }] }],
    relations: [],
  }
  const input = [
    {
      from: { type: 'character', name: '인물' },
      to: { type: 'character', name: '친구' },
      type: 'FRIENDLY',
      at: 5,
    },
    {
      from: { type: 'character', name: '인물' },
      to: { type: 'organization', name: '단체' },
      type: 'AFFILIATION',
      at: 10,
    },
  ]
  const plan = planWikiRelations(draft, input)
  expect(plan[1].body).toMatchObject({
    from: { type: 'CHARACTER', id: 'a' },
    to: { type: 'ORGANIZATION', id: 'c' },
    sourcePosition: point(10),
  })
  expect(planWikiRelations({ ...draft, relations: [plan[0].body] }, input)).toHaveLength(1)
  expect(() => planWikiRelations(draft, [{ ...input[1], at: 9 }])).toThrow()
  expect(() =>
    planWikiRelations(draft, [input[0], { ...input[0], from: input[0].to, to: input[0].from }]),
  ).toThrow()
  expect(() =>
    planWikiRelations(draft, [{ ...input[1], from: input[1].to, to: input[1].from }]),
  ).toThrow()
})

it('재시도 시 이미 저장된 동일 행적을 건너뛰고 기존 프로필의 가장 가까운 값을 이어받는다', () => {
  const draft = {
    status: 'DRAFT',
    position: { unit: 'PAGE', value: 100 },
    organizations: [],
    characters: [
      {
        entityId: 'id',
        firstRevealAt: { unit: 'PAGE', value: 3 },
        profiles: [
          { name: '인물', role: '조연', revealAt: { unit: 'PAGE', value: 3 } },
          { name: '인물', role: '주연', revealAt: { unit: 'PAGE', value: 20 } },
        ],
        entries: [{ type: 'EVENT', title: '사건', revealAt: { unit: 'PAGE', value: 30 } }],
      },
    ],
  }
  const plan = planWikiImport(draft, [
    {
      type: 'character',
      name: '인물',
      profiles: [{ at: 40, description: '변경' }],
      events: [{ at: 30, content: '사건' }],
    },
  ])
  expect(plan).toHaveLength(1)
  expect(plan[0]).toMatchObject({
    entityId: 'id',
    type: 'profile',
    body: { role: '주연', description: '변경' },
  })
})
