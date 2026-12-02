import { WikiImage } from './WikiImage'
import { useState } from 'react'
import { DetailTabs } from '@/components/common-ui'
import { isOrganizationRelation } from './organizationRelations'
import { ExpandableDescription } from './ExpandableDescription'

const options = [
  { value: 'members', label: '구성원' },
  { value: 'relations', label: '관계' },
  { value: 'events', label: '주요 행적' },
]

const labels = {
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

/** 공개 단체 상세를 읽은 지점에 맞춰 표시한다. */
export const WikiOrganizationDetail = ({
  entity,
  position,
  characters = [],
  organizations = [],
}) => {
  const [tab, setTab] = useState('members')
  const visible = (point) =>
    point?.value == null || (point.unit === position.unit && point.value <= position.value)
  const positionText = (point) =>
    point?.value == null ? '' : `${point.value}${point.unit === 'PAGE' ? '페이지' : '화'}`
  const members = (entity.members ?? []).filter((item) => visible(item.revealAt))
  const relations = (entity.relations ?? []).filter(
    (item) => visible(item.revealAt) && isOrganizationRelation(item, entity.entityId),
  )
  const events = (entity.entries ?? [])
    .filter((item) => item.type === 'EVENT' && visible(item.revealAt))
    .slice()
    .sort((a, b) => (b.revealAt?.value ?? 0) - (a.revealAt?.value ?? 0))
  const groups = relations.reduce((result, relation) => {
    const label = labels[relation.type] ?? relation.type ?? '관계'
    ;(result[label] ??= []).push(relation)
    return result
  }, {})
  const otherEndpoint = (item) => (item.from?.id === entity.entityId ? item.to : item.from)

  return (
    <section>
      <div className="flex h-10 items-center justify-between gap-3">
        <h1 className="text-title font-bold">단체 정보</h1>
        <span className="rounded-full bg-teal-subtle px-3 py-1 text-label text-teal-strong">
          {positionText(position)}까지
        </span>
      </div>
      <div className="mt-3 flex items-center gap-3.5 rounded-lg border border-border p-3">
        <div className="size-33 shrink-0 overflow-hidden rounded-lg bg-control-neutral">
          {entity.imageUrl && (
            <WikiImage src={entity.imageUrl} className="size-full object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-headline font-bold">{entity.name}</h2>
          {entity.description && (
            <ExpandableDescription
              key={entity.description}
              className="mt-2 text-label text-text-secondary"
            >
              {entity.description}
            </ExpandableDescription>
          )}
          {Array.isArray(entity.members) && (
            <p className="mt-2 text-label text-text-secondary">
              인원 <span className="ml-3 text-text-primary">{members.length}명</span>
            </p>
          )}
        </div>
      </div>
      <DetailTabs className="mt-3" options={options} value={tab} onChange={setTab} />
      <div className="p-3">
        {tab === 'members' && (
          <>
            <h3 className="text-body-lg font-medium">구성원</h3>
            {members.length === 0 ? (
              <p className="mt-5 text-label text-text-secondary">공개된 구성원이 없어요.</p>
            ) : (
              <ul className="mt-3">
                {members.map((item) => {
                  const person = otherEndpoint(item)
                  const imageUrl =
                    person?.imageUrl ||
                    characters.find((entry) => entry.entityId === person?.id && entry.imageUrl)
                      ?.imageUrl
                  return (
                    <li key={item.relationId} className="flex min-h-[72px] items-center gap-3">
                      <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-control-neutral">
                        {imageUrl && (
                          <WikiImage className="size-full object-cover" src={imageUrl} />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-body font-medium">
                          {person?.name || '이름 정보 없음'}
                        </span>
                        <span className="text-caption text-text-secondary">
                          {positionText(item.revealAt)}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
        {tab === 'relations' && (
          <>
            {relations.length === 0 ? (
              <p className="mt-2 text-label text-text-secondary">공개된 관계가 없어요.</p>
            ) : (
              Object.entries(groups).map(([label, items]) => (
                <div className="mt-4 first:mt-0" key={label}>
                  <h3 className="text-label font-bold">{label}</h3>
                  <ul className="mt-2 border-l border-border pl-3">
                    {items.map((item) => {
                      const other = otherEndpoint(item)
                      const imageUrl =
                        other?.imageUrl ||
                        organizations.find(
                          (entry) => entry.entityId === other?.id && entry.imageUrl,
                        )?.imageUrl
                      return (
                        <li key={item.relationId} className="flex min-h-20 items-center gap-3">
                          <span className="size-15 shrink-0 overflow-hidden rounded-lg bg-control-neutral">
                            {imageUrl && (
                              <WikiImage className="size-full object-cover" src={imageUrl} />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-body-lg font-bold">
                              {other?.name || '이름 정보 없음'}
                            </span>
                            {item.description && (
                              <span className="text-caption text-text-secondary">
                                {item.description}
                              </span>
                            )}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))
            )}
          </>
        )}
        {tab === 'events' && (
          <>
            <div className="flex items-center justify-between">
              <h3 className="text-body-lg font-medium">주요 행적</h3>
              <span className="text-caption text-text-muted">최신순</span>
            </div>
            {events.length === 0 ? (
              <p className="mt-5 text-label text-text-secondary">공개된 행적이 없어요.</p>
            ) : (
              <ul className="mt-3">
                {events.map((item) => (
                  <li key={item.entryId} className="flex min-h-10 items-start gap-2 py-2">
                    <span className="min-w-0 flex-1 text-body break-words">
                      {item.title || item.content}
                    </span>
                    <span className="shrink-0 text-caption text-text-muted">
                      {positionText(item.revealAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  )
}
