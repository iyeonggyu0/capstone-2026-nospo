// Swagger의 공개 인물·단체 상세 응답 형태를 따르는 시각 확인용 데이터다.
const position = (value) => ({ unit: 'EPISODE', value })

export const previewPersonResponse = {
  entityId: 'preview-1',
  name: '서하준',
  imageUrl: null,
  description: '항해사',
  profiles: [
    {
      profileId: 'profile-1',
      name: '서하준',
      gender: '남성',
      personality: '침착하고 신중함',
      description: '항해사',
      role: '주인공',
      imageAssetId: null,
      revealAt: position(2),
    },
  ],
  entries: [
    {
      entryId: 'entry-1',
      type: 'EVENT',
      title: '폭풍을 피해 새로운 항로를 제안',
      content: '동료들과 함께 안전한 항로를 찾았다.',
      revealAt: position(12),
      sourcePosition: position(12),
    },
    {
      entryId: 'entry-2',
      type: 'ABILITY',
      title: '항로 읽기',
      content: '바람과 조류의 변화를 읽는다.',
      revealAt: position(4),
      sourcePosition: position(4),
    },
  ],
  relations: [
    {
      relationId: 'relation-1',
      from: { type: 'CHARACTER', id: 'preview-1', name: '서하준' },
      to: { type: 'CHARACTER', id: 'preview-2', name: '배서현' },
      type: '우호',
      description: '함께 항해하는 동료',
    },
  ],
  affiliations: [],
  members: [],
  appliedPosition: position(32),
  wikiVersion: 1,
}

// 단체 상세도 같은 공개 상세 API를 사용한다. 멤버는 관계 응답으로 표현된다.
export const previewGroupResponse = {
  entityId: 'preview-g1',
  name: '그리핀도르',
  imageUrl: null,
  description: '함께 항해하는 단체',
  profiles: [],
  entries: [
    {
      entryId: 'm1',
      type: 'EVENT',
      title: '첫 출항',
      content: '첫 출항',
      revealAt: position(4),
      sourcePosition: position(4),
    },
    {
      entryId: 'm2',
      type: 'EVENT',
      title: '낡은 지도를 발견',
      content: '낡은 지도를 발견',
      revealAt: position(7),
      sourcePosition: position(7),
    },
    {
      entryId: 'm3',
      type: 'EVENT',
      title: '폭풍을 피해 항로를 제안',
      content: '폭풍을 피해 항로를 제안',
      revealAt: position(12),
      sourcePosition: position(12),
    },
    {
      entryId: 'm4',
      type: 'EVENT',
      title: '아직 모르는 미래 행적',
      content: '아직 모르는 미래 행적',
      revealAt: position(40),
      sourcePosition: position(40),
    },
  ],
  relations: [],
  affiliations: [],
  members: [
    {
      relationId: 'member-1',
      from: { type: 'CHARACTER', id: 'p1', name: '이영규' },
      to: { type: 'ORGANIZATION', id: 'preview-g1', name: '그리핀도르' },
      type: 'MEMBER',
      description: '',
    },
    {
      relationId: 'member-2',
      from: { type: 'CHARACTER', id: 'p2', name: '배서현' },
      to: { type: 'ORGANIZATION', id: 'preview-g1', name: '그리핀도르' },
      type: 'MEMBER',
      description: '',
    },
    {
      relationId: 'member-3',
      from: { type: 'CHARACTER', id: 'p3', name: '김민솔' },
      to: { type: 'ORGANIZATION', id: 'preview-g1', name: '그리핀도르' },
      type: 'MEMBER',
      description: '',
    },
  ],
  appliedPosition: position(32),
  wikiVersion: 1,
}

// 현재 인물 편집 화면이 사용하는 화면 모델로 변환한다.
export const previewPeopleFromResponse = () => {
  const { entityId, profiles, entries, relations, imageUrl } = previewPersonResponse
  const profile = profiles[0]
  const items = (type) =>
    entries
      .filter((entry) => entry.type === type)
      .map((entry) => ({
        id: entry.entryId,
        title: entry.title,
        content: entry.content,
        revealAt: entry.revealAt.value,
      }))
  return [
    {
      id: entityId,
      name: profile.name,
      gender: profile.gender,
      role: profile.role,
      personality: profile.personality,
      firstRevealAt: profile.revealAt.value,
      imageUrl,
      entries: items('EVENT'),
      abilities: items('ABILITY'),
      otherEntries: items('OTHER'),
      relations: { 우호: relations.map((relation) => relation.to.name) },
    },
    { id: 'preview-2', name: '배서현', gender: '여성', role: '주연', firstRevealAt: 3 },
    { id: 'preview-3', name: '김민솔', role: '조연', firstRevealAt: 7 },
  ]
}
