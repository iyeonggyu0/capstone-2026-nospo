import { WikiImage } from './WikiImage'
import { useState } from 'react'
import { ExpandableDescription } from './ExpandableDescription'

const tabs = [
  ['EVENT', '주요 행적'],
  ['ABILITY', '능력 · 기술'],
  ['RELATION', '관계'],
  ['OTHER', '기타'],
]

const relationLabels = {
  FRIENDLY: '우호',
  FRIEND: '우호',
  ALLY: '우호',
  HOSTILE: '대립',
  ENEMY: '대립',
  NEUTRAL: '중립',
  우호: '우호',
  대립: '대립',
  중립: '중립',
}

/** 현재 읽기 지점에서 공개된 인물 프로필과 항목을 보여준다. */
export const WikiPersonDetail = ({ entity, position, characters = [] }) => {
  const [tab, setTab] = useState('EVENT')
  const [showAbilities, setShowAbilities] = useState(true)
  const isVisible = (point) =>
    point?.value == null || (point.unit === position.unit && point.value <= position.value)
  const profiles = (entity.profiles ?? [])
    .filter((profile) => isVisible(profile.revealAt))
    .slice()
    .sort((a, b) => (b.revealAt?.value ?? 0) - (a.revealAt?.value ?? 0))
  const profile = profiles[0] ?? {}
  const entries = (entity.entries ?? [])
    .filter((entry) => entry.type === tab && isVisible(entry.revealAt))
    .slice()
    .sort((a, b) => (b.revealAt?.value ?? 0) - (a.revealAt?.value ?? 0))
  const relations = (entity.relations ?? []).filter((relation) => isVisible(relation.revealAt))
  const grouped = relations.reduce((groups, relation) => {
    const label = relationLabels[relation.type] ?? relation.type ?? '관계'
    ;(groups[label] ??= []).push(relation)
    return groups
  }, {})
  const affiliations = (entity.affiliations ?? [])
    .filter((relation) => isVisible(relation.revealAt))
    .map((relation) =>
      relation.from?.id === entity.entityId ? relation.to?.name : relation.from?.name,
    )
    .filter(Boolean)
  const positionText = (point) =>
    point?.value == null ? '' : `${point.value}${point.unit === 'PAGE' ? '페이지' : '화'}`
  const fields = [
    ['비중', profile.role],
    ['소속', affiliations.join(', ')],
    ['성향', profile.personality],
  ].filter(([, value]) => value)

  return (
    <section>
      <div className="flex h-10 items-center justify-between gap-3">
        <h1 className="text-title font-bold">인물 정보</h1>
        <span className="rounded-full bg-teal-subtle px-3 py-1 text-label text-teal-strong">
          {positionText(position)}까지
        </span>
      </div>
      <div className="mt-3 rounded-lg border border-border p-3">
        <div className="flex items-center gap-3.5">
          <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-control-neutral">
            {entity.imageUrl && (
              <WikiImage src={entity.imageUrl} className="size-full object-cover" />
            )}
          </div>
          <h2 className="min-w-0 flex-1 truncate text-headline font-bold">
            {profile.name || entity.name}
          </h2>
          {profile.gender && (
            <span className="shrink-0 text-label text-text-secondary">{profile.gender}</span>
          )}
        </div>
        {fields.length > 0 && (
          <dl className="mt-3 space-y-1.5">
            {fields.map(([label, value]) => (
              <div className="flex gap-3.5" key={label}>
                <dt className="w-14 shrink-0 text-caption text-text-secondary">{label}</dt>
                <dd className="min-w-0 flex-1 text-body font-medium break-words">
                  {label === '성향' ? (
                    <ExpandableDescription>{value}</ExpandableDescription>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {(profile.description || entity.description) && (
          <ExpandableDescription
            key={profile.description || entity.description}
            className="mt-3 text-label text-text-secondary"
          >
            {profile.description || entity.description}
          </ExpandableDescription>
        )}
      </div>
      <div className="mt-3 grid grid-cols-4" role="tablist" aria-label="인물 정보">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`h-[42px] border-b text-label font-medium ${tab === value ? 'border-teal-strong text-teal-strong' : 'border-border text-text-secondary'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="p-3" role="tabpanel">
        <div className="flex items-center justify-between">
          <h3 className="text-body-lg font-medium">{tabs.find(([value]) => value === tab)?.[1]}</h3>
          {tab === 'ABILITY' ? (
            <button
              type="button"
              onClick={() => setShowAbilities((value) => !value)}
              className="text-caption text-text-secondary"
            >
              {showAbilities ? '숨김' : '표시'}
            </button>
          ) : (
            tab !== 'RELATION' && <span className="text-caption text-text-muted">최신순</span>
          )}
        </div>
        {tab === 'RELATION' ? (
          relations.length === 0 ? (
            <p className="mt-5 text-label text-text-secondary">공개된 관계가 없어요.</p>
          ) : (
            Object.entries(grouped).map(([label, items]) => (
              <div key={label} className="mt-4">
                <h4 className="text-label font-bold">{label}</h4>
                <ul
                  className={`mt-2 border-l pl-3 ${label === '우호' ? 'border-teal-strong' : label === '대립' ? 'border-red-error' : 'border-text-muted'}`}
                >
                  {items.map((relation) => {
                    const other =
                      relation.from?.id === entity.entityId ? relation.to : relation.from
                    const imageUrl =
                      other?.imageUrl ||
                      characters.find(
                        (character) => character.entityId === other?.id && character.imageUrl,
                      )?.imageUrl
                    return (
                      <li key={relation.relationId} className="flex min-h-20 items-center gap-3">
                        <span className="size-15 shrink-0 overflow-hidden rounded-lg bg-control-neutral">
                          {imageUrl && (
                            <WikiImage src={imageUrl} className="size-full object-cover" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-body font-medium">
                            {other?.name || '이름 정보 없음'}
                          </span>
                          <span className="text-caption text-text-secondary">
                            {[positionText(relation.revealAt), relation.description]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))
          )
        ) : tab === 'ABILITY' && !showAbilities ? (
          <p className="mt-5 text-label text-text-secondary">능력 · 기술을 숨겼어요.</p>
        ) : entries.length === 0 ? (
          <p className="mt-5 text-label text-text-secondary">공개된 내용이 없어요.</p>
        ) : (
          <ul className="mt-3">
            {entries.map((entry) => (
              <li key={entry.entryId} className="flex min-h-10 items-start gap-2 py-2">
                {tab === 'ABILITY' ? (
                  <>
                    <span aria-hidden="true" className="text-caption text-text-muted">
                      Ⅱ
                    </span>
                    <span className="w-16 shrink-0 text-label font-medium break-words text-teal-strong">
                      {entry.title}
                    </span>
                    <span className="min-w-0 flex-1 text-caption break-words text-text-secondary">
                      {entry.content}
                    </span>
                  </>
                ) : (
                  <span className="min-w-0 flex-1 text-body break-words">
                    {entry.title || entry.content}
                  </span>
                )}
                <span className="shrink-0 text-caption text-text-muted">
                  {positionText(entry.revealAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
