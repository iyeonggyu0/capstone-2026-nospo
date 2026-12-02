import { useEffect, useState } from 'react'
import { DetailTabs } from '@/components/common-ui'
import { getWikiDraftAsset } from '../api/wikiDrafts'

/** 인증이 필요한 초안 이미지를 불러와 표시한다. */
export const DraftImage = ({ assetId, imageUrl }) => {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!assetId) return
    const controller = new AbortController()
    let objectUrl
    getWikiDraftAsset(assetId, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => {})
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [assetId])
  const src = assetId ? url : imageUrl
  return src ? <img alt="" src={src} className="size-full object-cover" /> : null
}

const groups = [
  ['FRIENDLY', '우호'],
  ['HOSTILE', '대립'],
  ['NEUTRAL', '중립'],
]
const aliases = {
  우호: 'FRIENDLY',
  대립: 'HOSTILE',
  중립: 'NEUTRAL',
  ALLY: 'FRIENDLY',
  ENEMY: 'HOSTILE',
}
const field = 'w-full rounded-lg border border-border bg-surface px-3 py-2 text-body'

/** 목록 안에서 항목의 제목, 내용과 공개 지점을 편집한다. */
const EntryForm = ({ entry, onChange, onSubmit, onCancel, busy, unit, max }) => (
  <form onSubmit={onSubmit} className="mt-3 flex flex-wrap items-start gap-2 py-2">
    <input
      aria-label={entry.type === 'ABILITY' ? '능력 이름' : '추가할 내용'}
      placeholder={entry.type === 'ABILITY' ? '능력 이름' : '추가할 내용을 입력하세요.'}
      value={entry.title}
      onChange={(event) => onChange({ ...entry, title: event.target.value })}
      required
      className={
        entry.type === 'ABILITY'
          ? 'w-20 min-w-0 rounded bg-control-neutral px-2 py-1 text-caption'
          : 'min-w-0 flex-1 rounded bg-control-neutral px-2 py-1 text-label'
      }
    />
    {entry.type === 'ABILITY' && (
      <textarea
        aria-label="능력 설명"
        placeholder="능력 설명"
        value={entry.content || ''}
        onChange={(event) => onChange({ ...entry, content: event.target.value })}
        className="min-h-9 min-w-0 flex-1 resize-y rounded bg-control-neutral px-2 py-1 text-caption"
      />
    )}
    <label className="flex shrink-0 items-center gap-1 text-caption text-text-muted">
      <input
        aria-label={`공개 지점 (${unit})`}
        type="number"
        min="0"
        max={max}
        required
        value={entry.revealAt}
        onChange={(event) => onChange({ ...entry, revealAt: event.target.value })}
        className="w-12 rounded bg-control-neutral px-1 py-1 text-center"
      />
      {unit}
    </label>
    <button type="submit" disabled={busy} className="shrink-0 py-1 text-caption text-teal-strong">
      {busy ? '저장 중' : '저장'}
    </button>
    <button
      type="button"
      disabled={busy}
      onClick={onCancel}
      className="shrink-0 py-1 text-caption text-red-error"
    >
      취소
    </button>
  </form>
)

/** 초안의 현재 대상에 공개된 항목과 관계 편집 동작을 보여준다. */
export const WikiDraftDetail = ({
  draft,
  entity,
  kind,
  profile,
  busy,
  onEditProfile,
  onAddProfile,
  onEditEntry,
  entry,
  onEntryChange,
  onSaveEntry,
  onCancelEntry,
  onDeleteEntry,
  onRelationChange,
  onRelationDelete,
  onDelete,
}) => {
  const [tab, setTab] = useState(kind === 'characters' ? 'EVENT' : 'MEMBER')
  const [search, setSearch] = useState('')
  const [targetId, setTargetId] = useState('')
  const [relationType, setRelationType] = useState('FRIENDLY')
  const [relationPosition, setRelationPosition] = useState(String(draft.position.value))
  const [dragged, setDragged] = useState(null)
  const [showAbilities, setShowAbilities] = useState(true)
  const unit = draft.position.unit === 'PAGE' ? '페이지' : '화'
  const visible = (point) => point?.value == null || point.value <= draft.position.value
  const options =
    kind === 'characters'
      ? [
          { value: 'EVENT', label: '주요 행적' },
          { value: 'ABILITY', label: '능력 · 기술' },
          { value: 'RELATION', label: '관계' },
          { value: 'OTHER', label: '기타' },
        ]
      : [
          { value: 'MEMBER', label: '구성원' },
          { value: 'RELATION', label: '관계' },
          { value: 'EVENT', label: '주요 행적' },
        ]
  const entries = (entity.entries ?? [])
    .filter((item) => item.type === tab && visible(item.revealAt))
    .slice()
    .sort((a, b) => (b.revealAt?.value ?? 0) - (a.revealAt?.value ?? 0))
  const currentType = kind === 'characters' ? 'CHARACTER' : 'ORGANIZATION'
  const targetType = tab === 'MEMBER' ? 'CHARACTER' : currentType
  const lookup = [...(draft.characters ?? []), ...(draft.organizations ?? [])]
  const nameOf = (id) => {
    const item = lookup.find((value) => value.entityId === id)
    return (
      item?.profiles
        ?.filter((p) => visible(p.revealAt))
        .slice()
        .sort((a, b) => (b.revealAt?.value ?? 0) - (a.revealAt?.value ?? 0))[0]?.name ||
      item?.name ||
      '이름 정보 없음'
    )
  }
  const relations = (draft.relations ?? []).filter(
    (item) =>
      visible(item.revealAt) &&
      (item.from?.id === entity.entityId || item.to?.id === entity.entityId) &&
      (tab === 'MEMBER'
        ? item.type === 'AFFILIATION'
        : item.type !== 'AFFILIATION' &&
          (item.from?.id === entity.entityId ? item.to?.type : item.from?.type) === currentType),
  )
  const candidates = (targetType === 'CHARACTER' ? draft.characters : draft.organizations) ?? []
  const available = candidates.filter(
    (item) =>
      item.entityId !== entity.entityId &&
      visible(item.firstRevealAt) &&
      nameOf(item.entityId).includes(search) &&
      !relations.some((r) => r.from?.id === item.entityId || r.to?.id === item.entityId),
  )
  const other = (relation) => (relation.from.id === entity.entityId ? relation.to : relation.from)
  const target = lookup.find((item) => item.entityId === targetId)
  const minimumPosition = Math.max(
    entity.firstRevealAt?.value ?? 0,
    target?.firstRevealAt?.value ?? 0,
  )
  const positionValue = Number(relationPosition)
  const validPosition =
    relationPosition !== '' &&
    Number.isInteger(positionValue) &&
    positionValue >= minimumPosition &&
    positionValue <= draft.position.value
  const positionText = (point) =>
    point?.value == null ? '' : `${point.value}${point.unit === 'PAGE' ? '페이지' : '화'}`
  const addRelation = async () => {
    if (!targetId || !validPosition || busy) return
    const point = { unit: draft.position.unit, value: positionValue }
    const from =
      tab === 'MEMBER'
        ? { type: 'CHARACTER', id: targetId }
        : { type: currentType, id: entity.entityId }
    const to =
      tab === 'MEMBER'
        ? { type: 'ORGANIZATION', id: entity.entityId }
        : { type: targetType, id: targetId }
    const saved = await onRelationChange(null, {
      from,
      to,
      type: tab === 'MEMBER' ? 'AFFILIATION' : relationType,
      description: '',
      revealAt: point,
      sourcePosition: point,
      events: [],
    })
    if (saved) setTargetId('')
  }
  const move = (relation, type) => {
    if (busy || (aliases[relation.type] ?? relation.type) === type) return
    if (!window.confirm('관계 유형을 변경하면 기존 관계 자체가 수정됩니다. 계속할까요?')) return
    onRelationChange(relation.relationId, {
      from: relation.from,
      to: relation.to,
      type,
      description: relation.description ?? '',
      revealAt: relation.revealAt,
      sourcePosition: relation.sourcePosition,
      events: relation.events ?? [],
    })
  }
  const renderRelation = (relation) => (
    <li
      key={relation.relationId}
      draggable={!busy && tab !== 'MEMBER'}
      onDragStart={() => setDragged(relation)}
      onDragEnd={() => setDragged(null)}
      className="flex min-h-[72px] items-center gap-3 py-2"
    >
      <span className="size-10 shrink-0 rounded-full bg-teal-strong" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-medium">{nameOf(other(relation)?.id)}</span>
        <span className="text-caption text-text-secondary">{positionText(relation.revealAt)}</span>
      </span>
      {tab !== 'MEMBER' && (
        <select
          aria-label={`${nameOf(other(relation)?.id)} 관계 변경`}
          value={aliases[relation.type] ?? relation.type}
          disabled={busy}
          onChange={(event) => move(relation, event.target.value)}
          className="max-w-20 bg-surface p-1 text-caption text-text-secondary"
        >
          {!groups.some(([type]) => type === (aliases[relation.type] ?? relation.type)) && (
            <option value={relation.type}>{relation.type}</option>
          )}
          {groups.map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => onRelationDelete(relation.relationId)}
        className="text-caption text-red-error"
      >
        삭제
      </button>
    </li>
  )
  return (
    <section>
      <div className="flex h-10 items-center justify-between">
        <h1 className="text-title font-bold">{kind === 'characters' ? '인물' : '단체'} 정보</h1>
        <span className="rounded-full bg-teal-subtle px-3 py-1 text-label text-teal-strong">
          {draft.position.value}
          {unit}까지
        </span>
      </div>
      <div className="mt-3 rounded-lg border border-border p-3">
        <div className="flex items-center gap-3">
          <span className="size-14 shrink-0 overflow-hidden rounded-lg bg-teal-strong">
            <DraftImage
              key={profile?.imageAssetId}
              assetId={profile?.imageAssetId}
              imageUrl={entity.imageUrl}
            />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-headline font-bold">{profile?.name || entity.name}</h2>
            {profile?.gender && (
              <p className="text-caption text-text-secondary">{profile.gender}</p>
            )}
          </div>
        </div>
        {profile?.role && (
          <p className="mt-3 text-label">
            비중 <span className="ml-4">{profile.role}</span>
          </p>
        )}
        {profile?.personality && (
          <p className="mt-2 text-label">
            성향 <span className="ml-4">{profile.personality}</span>
          </p>
        )}
        <div className="mt-3 flex gap-4 text-label text-teal-strong">
          <button type="button" onClick={onEditProfile} disabled={!profile}>
            기본 정보 수정
          </button>
          <button type="button" onClick={onAddProfile}>
            새 지점 정보 추가
          </button>
          <button type="button" onClick={onDelete} className="text-red-error" disabled={busy}>
            삭제
          </button>
        </div>
      </div>
      <DetailTabs
        className="mt-3"
        options={options}
        value={tab}
        onChange={(value) => {
          if (entry && !window.confirm('작성 중인 항목을 취소하고 탭을 변경할까요?')) return
          if (entry) onCancelEntry()
          setTab(value)
          setTargetId('')
          setSearch('')
        }}
      />
      {tab === 'RELATION' || tab === 'MEMBER' ? (
        <div className="py-4">
          <h3 className="text-body-lg font-medium">{tab === 'MEMBER' ? '구성원' : '관계'}</h3>
          <label className="mt-3 block text-label">
            <span className="sr-only">
              {tab === 'MEMBER' || kind === 'characters' ? '인물 검색' : '단체 검색'}
            </span>
            <input
              className="h-9 w-full rounded-lg bg-control-neutral px-3 text-label"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setTargetId('')
              }}
              placeholder={tab === 'MEMBER' || kind === 'characters' ? '인물 검색' : '단체 검색'}
            />
          </label>
          <div className="mt-2 flex gap-2">
            <select
              aria-label="추가할 대상"
              className={`${field} min-w-0 flex-1`}
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
            >
              <option value="">선택</option>
              {available.map((item) => (
                <option key={item.entityId} value={item.entityId}>
                  {nameOf(item.entityId)}
                </option>
              ))}
            </select>
            {tab === 'RELATION' && (
              <select
                aria-label="관계 유형"
                value={relationType}
                onChange={(event) => setRelationType(event.target.value)}
                className="rounded-lg border border-border bg-surface px-2 text-label"
              >
                {groups.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={addRelation}
              disabled={busy || !targetId || !validPosition}
              className="rounded-lg bg-teal-strong px-3 text-label text-white disabled:opacity-50"
            >
              추가
            </button>
          </div>
          <label className="mt-3 flex items-center gap-2 text-label text-text-secondary">
            공개 지점
            <input
              aria-label={`관계 공개 지점 (${unit})`}
              className="w-24 rounded-lg border border-border bg-surface px-2 py-1 text-text-primary"
              type="number"
              min={minimumPosition}
              max={draft.position.value}
              value={relationPosition}
              onChange={(event) => setRelationPosition(event.target.value)}
            />
            {unit}
          </label>
          {targetId && !validPosition && (
            <p className="mt-1 text-caption text-red-error" role="alert">
              공개 지점은 {minimumPosition}
              {unit}부터 {draft.position.value}
              {unit}까지 입력해 주세요.
            </p>
          )}
          {tab === 'MEMBER' ? (
            <ul className="mt-3">{relations.map(renderRelation)}</ul>
          ) : (
            groups.map(([type, label]) => (
              <div
                key={type}
                className="mt-4"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  if (dragged) move(dragged, type)
                  setDragged(null)
                }}
              >
                <h4 className="text-label font-bold">{label}</h4>
                <ul
                  className={`mt-2 min-h-4 border-l pl-3 ${type === 'FRIENDLY' ? 'border-teal-strong' : type === 'HOSTILE' ? 'border-red-error' : 'border-text-muted'}`}
                >
                  {relations
                    .filter((item) => (aliases[item.type] ?? item.type) === type)
                    .map(renderRelation)}
                </ul>
              </div>
            ))
          )}
          {tab === 'RELATION' &&
            relations.some(
              (item) => !groups.some(([value]) => value === (aliases[item.type] ?? item.type)),
            ) && (
              <div className="mt-4">
                <h4 className="text-label font-bold">기타 관계</h4>
                <ul>
                  {relations
                    .filter(
                      (item) =>
                        !groups.some(([value]) => value === (aliases[item.type] ?? item.type)),
                    )
                    .map(renderRelation)}
                </ul>
              </div>
            )}
          {relations.length === 0 && (
            <p className="mt-4 text-caption text-text-secondary">아직 추가된 항목이 없어요.</p>
          )}
        </div>
      ) : (
        <div className="py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-body-lg font-medium">
              {options.find((option) => option.value === tab)?.label}
            </h3>
            {tab === 'ABILITY' ? (
              <button
                type="button"
                className="text-caption text-text-muted"
                onClick={() => setShowAbilities((value) => !value)}
              >
                {showAbilities ? '표시 | 숨김' : '숨김 | 표시'}
              </button>
            ) : (
              <span className="text-caption text-text-muted">최신순</span>
            )}
          </div>
          {entry && !entry.entryId && (
            <EntryForm
              entry={entry}
              onChange={onEntryChange}
              onSubmit={onSaveEntry}
              onCancel={onCancelEntry}
              busy={busy}
              unit={unit}
              max={draft.position.value}
            />
          )}
          <ul className="mt-3">
            {entries.map((item) => (
              <li key={item.entryId}>
                {entry?.entryId === item.entryId ? (
                  <EntryForm
                    entry={entry}
                    onChange={onEntryChange}
                    onSubmit={onSaveEntry}
                    onCancel={onCancelEntry}
                    busy={busy}
                    unit={unit}
                    max={draft.position.value}
                  />
                ) : (
                  (tab !== 'ABILITY' || showAbilities) && (
                    <div className="flex min-h-10 items-start gap-2 py-2.5">
                      {tab === 'ABILITY' && (
                        <span aria-hidden="true" className="text-caption text-text-muted">
                          Ⅱ
                        </span>
                      )}
                      <span
                        className={
                          tab === 'ABILITY'
                            ? 'w-16 shrink-0 text-label font-medium break-words text-teal-strong'
                            : 'min-w-0 flex-1 text-body break-words'
                        }
                      >
                        {item.title}
                      </span>
                      {tab === 'ABILITY' && (
                        <span className="min-w-0 flex-1 text-caption break-words text-text-secondary">
                          {item.content}
                        </span>
                      )}
                      <span className="shrink-0 text-caption text-text-muted">
                        {positionText(item.revealAt)}
                      </span>
                      <button
                        type="button"
                        className="shrink-0 text-caption text-teal-strong"
                        disabled={Boolean(entry)}
                        onClick={() => onEditEntry(item)}
                      >
                        편집
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(item)}
                        className="shrink-0 text-caption text-red-error"
                        disabled={busy || Boolean(entry)}
                      >
                        삭제
                      </button>
                    </div>
                  )
                )}
              </li>
            ))}
          </ul>
          {entries.length === 0 && (
            <p className="mt-4 text-caption text-text-secondary">추가된 내용이 없어요.</p>
          )}
          <button
            type="button"
            onClick={() =>
              onEditEntry({ type: tab, title: '', content: '', revealAt: draft.position.value })
            }
            disabled={Boolean(entry)}
            className="mt-4 w-full py-3 text-center text-caption text-text-muted"
          >
            추가 ＋
          </button>
        </div>
      )}
    </section>
  )
}
