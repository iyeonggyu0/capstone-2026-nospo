import { WikiEntityPageSkeleton } from '@/features/wiki/components/WikiEntitySkeleton'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { BookContext } from '@/components/BookContext'
import { Notice } from '@/components/Notice'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/common-ui'
import sparklesIcon from '@/assets/icons/wiki/sparkles.svg'
import { ROUTES } from '@/constants/routes'
import { invalidateReadingQueries, invalidateSubmissionQueries } from '@/lib/query-client'
import {
  createWikiAffiliation,
  deleteWikiDraft,
  editWikiDraft,
  getWikiDraft,
  getBook,
  getShelfBook,
  submitWikiDraft,
  updateWikiDraftPosition,
  updateShelfProgress,
  uploadWikiDraftAsset,
  DraftImage,
  WikiCharacterImagePicker,
  WikiDraftDetail,
  ReviewProgressScreen,
} from '@/features/wiki'
import { previewGroupResponse, previewPersonResponse } from '@/features/wiki/previewWiki'

const field = 'w-full rounded-lg border border-border bg-surface px-3 py-2 text-body'

/** 서버 초안을 유지하며 인물과 단체의 프로필 및 항목을 편집한다. */
const WikiDraftPage = () => {
  const { draftId } = useParams()
  const { state, search } = useLocation()
  const navigate = useNavigate()
  const preview = import.meta.env.DEV && new URLSearchParams(search).has('preview')
  const [draft, setDraft] = useState(() =>
    preview
      ? {
          bookId: 'preview',
          position: { unit: 'EPISODE', value: 32 },
          characters: [previewPersonResponse],
          organizations: [
            {
              ...previewGroupResponse,
              profiles: [
                {
                  profileId: 'preview-profile',
                  name: previewGroupResponse.name,
                  description: previewGroupResponse.description,
                  revealAt: { unit: 'EPISODE', value: 1 },
                },
              ],
            },
          ],
        }
      : null,
  )
  const [etag, setEtag] = useState(null)
  const [book, setBook] = useState(state?.book)
  const bookDetail = useQuery({
    queryKey: ['book', draft?.bookId],
    queryFn: ({ signal }) => getBook(draft.bookId, signal),
    enabled: !preview && !!draft?.bookId,
    retry: false,
  })
  const [kind, setKind] = useState('characters')
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(null)
  const [entry, setEntry] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [positionInput, setPositionInput] = useState(null)
  const [affiliation, setAffiliation] = useState('')
  const [affiliationId, setAffiliationId] = useState(null)
  const submissionKey = useRef(crypto.randomUUID())

  const reload = useCallback(async () => {
    const result = await getWikiDraft(draftId)
    setDraft(result.data)
    setEtag(result.etag)
    if (!result.etag) throw new Error('초안 버전을 확인할 수 없어요.')
    if (!state?.book && result.data?.bookId) {
      getShelfBook(result.data.bookId)
        .then((data) => setBook(data.book))
        .catch(() => {})
    }
    return result
  }, [draftId, state?.book])
  useEffect(() => {
    if (preview) return
    let active = true
    getWikiDraft(draftId)
      .then((result) => {
        if (!active) return
        setDraft(result.data)
        setEtag(result.etag)
        if (!result.etag) setError('초안 버전을 확인할 수 없어요.')
        if (!state?.book && result.data?.bookId)
          getShelfBook(result.data.bookId)
            .then((data) => {
              if (active) setBook(data.book)
            })
            .catch(() => {})
      })
      .catch(() => {
        if (active) setError('초안을 불러오지 못했어요.')
      })
    return () => {
      active = false
    }
  }, [draftId, state?.book, preview])
  const unit = draft?.position?.unit === 'PAGE' ? '페이지' : '화'
  const maximumPosition =
    bookDetail.data?.positionUnit === draft?.position?.unit
      ? Number(bookDetail.data?.totalUnits) || undefined
      : undefined
  const position = (value) => ({ unit: draft.position.unit, value: Number(value) })
  const visibleAt = (value) => value == null || Number(value.value ?? value) <= draft.position.value
  const isVisibleItem = (item) =>
    visibleAt(item.firstRevealAt) &&
    (!item.profiles?.length || item.profiles.some((profile) => visibleAt(profile.revealAt)))
  const visibleItems = (draft?.[kind] ?? []).filter(isVisibleItem)
  const person = visibleItems.find((item) => item.entityId === selected)
  const visibleProfiles = (item) =>
    (item.profiles ?? [])
      .filter((profile) => visibleAt(profile.revealAt))
      .sort(
        (a, b) => Number(b.revealAt?.value ?? b.revealAt) - Number(a.revealAt?.value ?? a.revealAt),
      )
  const profile = person && visibleProfiles(person)[0]
  const changePosition = async (event) => {
    event.preventDefault()
    const value = Number(positionInput)
    if (positionInput === '' || !Number.isInteger(value) || value < 0 || busy) return
    setBusy(true)
    setError('')
    let shelfUpdated = false
    let draftUpdated = false
    try {
      if (preview) setDraft((current) => ({ ...current, position: { ...current.position, value } }))
      else {
        await updateShelfProgress(draft.bookId, { ...draft.position, value })
        shelfUpdated = true
        invalidateReadingQueries(draft.bookId)
        await updateWikiDraftPosition({ draftId, position: { ...draft.position, value }, etag })
        draftUpdated = true
        await reload()
      }
      setSelected(null)
      setForm(null)
      setEntry(null)
      setPositionInput(null)
    } catch (err) {
      setError(
        draftUpdated
          ? '진도는 변경됐지만 초안을 다시 불러오지 못했어요. 새로고침해 주세요.'
          : shelfUpdated
            ? '서재 진도는 변경됐지만 초안 지점은 변경되지 않았어요. 다시 시도해 주세요.'
            : err.message === 'PROGRESS_ETAG_MISSING'
              ? '서재 진도 버전을 확인할 수 없어요. 다시 불러온 뒤 시도해 주세요.'
              : '서재 진도를 변경하지 못했어요. 다시 시도해 주세요.',
      )
    } finally {
      setBusy(false)
    }
  }
  const change = async (method, path, body, currentEtag = etag) => {
    if (preview) {
      setError('미리보기에서는 저장하지 않아요.')
      return false
    }
    if (busy) return false
    setBusy(true)
    setError('')
    try {
      await editWikiDraft({ method, draftId, path, body, etag: currentEtag })
      submissionKey.current = crypto.randomUUID()
      return await reload()
    } catch (err) {
      setError(
        err.response?.status === 412
          ? '다른 화면에서 초안이 변경됐어요. 새로고침 후 다시 시도해 주세요.'
          : '저장하지 못했어요. 입력 내용과 공개 지점을 확인해 주세요.',
      )
      return false
    } finally {
      setBusy(false)
    }
  }
  const saveProfile = async (event) => {
    event.preventDefault()
    if (!form.name.trim()) {
      setError('이름을 입력해 주세요.')
      return
    }
    const revealAt = position(form.revealAt)
    let currentEtag = etag
    let imageAssetId = form.imageAssetId || null
    if (form.imageFile) {
      if (preview) {
        setError('미리보기에서는 저장하지 않아요.')
        return
      }
      setBusy(true)
      setError('')
      try {
        const uploaded = await uploadWikiDraftAsset({ draftId, file: form.imageFile, etag })
        currentEtag = uploaded.etag
        imageAssetId = uploaded.data?.assetId
        if (!currentEtag || !imageAssetId) throw new Error('이미지 업로드 결과 누락')
        setEtag(currentEtag)
        setForm((current) => ({ ...current, imageAssetId, imageFile: null }))
      } catch {
        setError('이미지를 업로드하지 못했어요. 다시 시도해 주세요.')
        setBusy(false)
        return
      }
      setBusy(false)
    }
    const input = {
      name: form.name.trim(),
      description: form.description,
      imageAssetId,
      revealAt,
    }
    if (kind === 'characters')
      Object.assign(input, {
        role: form.role || null,
        gender: form.gender || null,
        personality: form.personality || null,
        age: form.age ?? null,
        importance: form.importance ?? null,
      })
    const beforeCharacterIds = new Set((draft.characters ?? []).map((item) => item.entityId))
    const result = selected
      ? await change(
          form.profileId ? 'put' : 'post',
          `${kind}/${selected}/profiles${form.profileId ? `/${form.profileId}` : ''}`,
          input,
          currentEtag,
        )
      : await change('post', kind, { firstRevealAt: revealAt, profile: input }, currentEtag)
    if (!result) return
    if (!selected && affiliationId) {
      const character = (result.data.characters ?? []).find(
        (item) => !beforeCharacterIds.has(item.entityId),
      )
      if (!character) setError('인물은 추가됐지만 소속을 연결하지 못했어요.')
      else {
        try {
          await createWikiAffiliation({
            draftId,
            characterId: character.entityId,
            organizationId: affiliationId,
            position: revealAt,
            etag: result.etag,
          })
          submissionKey.current = crypto.randomUUID()
          await reload()
        } catch {
          setError('인물은 추가됐지만 소속을 연결하지 못했어요.')
        }
      }
    }
    setForm(null)
  }
  const saveEntry = async (event) => {
    event.preventDefault()
    const revealAt = position(entry.revealAt)
    const body = {
      type: entry.type,
      title: entry.title.trim(),
      content: entry.content?.trim() || entry.title.trim(),
      revealAt,
      sourcePosition: entry.sourcePosition ?? revealAt,
    }
    if (
      await change(
        entry.entryId ? 'put' : 'post',
        `${kind}/${selected}/entries${entry.entryId ? `/${entry.entryId}` : ''}`,
        body,
      )
    )
      setEntry(null)
  }
  const submit = async () => {
    if (preview) {
      setError('미리보기에서는 검수 제출을 하지 않아요.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await submitWikiDraft({ draftId, etag, idempotencyKey: submissionKey.current })
      invalidateSubmissionQueries()
      setDone(true)
    } catch (err) {
      setError(
        err.response?.data?.error?.code === 'POSITION_EXCEEDS_CURRENT'
          ? '초안 작성 지점이 현재 독서 진도보다 높아요. 서재에서 현재 독서 진도를 확인한 후 다시 제출해 주세요.'
          : '검수 제출에 실패했어요. 초안 내용을 확인한 후 다시 시도해 주세요.',
      )
    } finally {
      setBusy(false)
    }
  }
  /** 자동 저장된 초안을 폐기하고 도서 위키로 돌아간다. */
  const discardDraft = async () => {
    if (!window.confirm('자동 저장된 이 초안과 작성 내용을 모두 삭제할까요?')) return
    if (preview) {
      navigate(`${ROUTES.WIKI}/${draft.bookId}?preview`)
      return
    }
    setBusy(true)
    setError('')
    try {
      await deleteWikiDraft({ draftId, etag })
      invalidateSubmissionQueries()
      navigate(`${ROUTES.WIKI}/${draft.bookId}`, { replace: true })
    } catch (err) {
      setError(
        err.response?.status === 412
          ? '다른 화면에서 초안이 변경됐어요. 새로고침 후 다시 시도해 주세요.'
          : '초안을 삭제하지 못했어요. 다시 시도해 주세요.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (!draft)
    return error ? (
      <p className="px-5 py-8 text-body" role="alert">
        {error}
      </p>
    ) : (
      <WikiEntityPageSkeleton />
    )
  if (done)
    return (
      <div>
        <Header
          showBackButton
          onBack={() => navigate(`${ROUTES.WIKI}/${draft.bookId}`, { replace: true })}
        />
        <ReviewProgressScreen
          backTo={`${ROUTES.WIKI}/${draft.bookId}`}
          review={{
            status: 'PENDING',
            book: {
              title: book?.title || '선택한 도서',
              coverImageSrc: book?.coverUrl,
              accentText: `${draft.position.value}${unit}까지 읽음`,
              captionText: '스포일러 보호 중',
            },
          }}
        />
      </div>
    )
  return (
    <div className="mx-auto flex min-h-full max-w-[390px] flex-col">
      <Header
        showBackButton={Boolean(selected)}
        onBack={() => {
          if (entry && !window.confirm('작성 중인 항목을 취소하고 돌아갈까요?')) return
          setSelected(null)
          setForm(null)
          setEntry(null)
        }}
        rightContent={
          <button
            type="button"
            disabled={busy || Boolean(entry) || Boolean(form)}
            onClick={() => setPositionInput(String(draft.position.value))}
          >
            진도 변경
          </button>
        }
      />
      <div className="flex-1 px-5 pt-3 pb-6">
        {!selected && (
          <>
            <BookContext
              title={book?.title || '선택한 도서'}
              coverImageSrc={book?.coverUrl}
              accentText={`${draft.position.value}${unit}까지 읽음`}
              captionText="스포일러 보호 중"
              captionSize="label"
            />
            <p className="mt-3 text-right text-caption text-text-muted">
              현재 읽은 범위까지 위키 내용을 수정할 수 있어요.
            </p>
            <h1 className="mt-6 text-title font-bold">위키 내용 편집</h1>
            <p className="mt-2 text-caption text-text-secondary">
              변경 사항은 초안에 자동으로 저장돼요.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[
                ['characters', '인물'],
                ['organizations', '단체'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setKind(value)
                    setSelected(null)
                    setForm(null)
                    setEntry(null)
                  }}
                  className={`h-9 rounded-lg text-label ${kind === value ? 'bg-teal-selected text-white' : 'bg-control-neutral text-text-secondary'}`}
                >
                  {label} {(draft[value] ?? []).filter(isVisibleItem).length}
                </button>
              ))}
            </div>
            <Notice
              className="mt-3"
              content="검수 승인 시 AI 토큰 최대 10개를 보상으로 드려요."
              icon={<img alt="" className="size-4.25 shrink-0" src={sparklesIcon} />}
              theme="amber"
            />
          </>
        )}
        {error && (
          <p className="mt-4 text-caption text-red-error" role="alert">
            {error}
          </p>
        )}
        {!selected && !form && (
          <>
            <ul
              className={
                kind === 'organizations'
                  ? 'mt-4 grid grid-cols-2 gap-3'
                  : 'mt-4 divide-y divide-border'
              }
            >
              {visibleItems.map((item) => (
                <li key={item.entityId}>
                  <button
                    type="button"
                    className={
                      kind === 'organizations'
                        ? 'w-full text-left'
                        : 'flex min-h-14 w-full items-center justify-between text-left text-body'
                    }
                    onClick={() => setSelected(item.entityId)}
                  >
                    {kind === 'organizations' ? (
                      <>
                        <span className="block aspect-square w-full overflow-hidden rounded-xl bg-control-neutral">
                          <DraftImage
                            key={visibleProfiles(item)[0]?.imageAssetId}
                            assetId={visibleProfiles(item)[0]?.imageAssetId}
                            imageUrl={item.imageUrl}
                          />
                        </span>
                        <span className="mt-2 block text-body font-medium">
                          {visibleProfiles(item)[0]?.name || item.name}
                        </span>
                        <span className="mt-1 block text-caption text-text-secondary">
                          수정하기 ›
                        </span>
                      </>
                    ) : (
                      <>
                        <span>{visibleProfiles(item)[0]?.name}</span>
                        <span>›</span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="mx-auto mt-6 flex min-h-11 items-center gap-1.5 px-2 text-caption font-medium text-text-secondary"
              onClick={() => {
                setAffiliation('')
                setAffiliationId(null)
                setForm({
                  name: '',
                  description: '',
                  role: '주인공',
                  gender: '남성',
                  personality: '',
                  revealAt: draft.position.value,
                })
              }}
            >
              신규 {kind === 'characters' ? '인물' : '단체'} 추가 <span aria-hidden="true">＋</span>
            </button>
          </>
        )}
        {person && !form && (
          <WikiDraftDetail
            key={selected}
            draft={draft}
            entity={person}
            kind={kind}
            profile={profile}
            busy={busy}
            onEditProfile={() => setForm({ ...profile, revealAt: profile.revealAt.value })}
            onAddProfile={() =>
              setForm({ ...profile, profileId: null, revealAt: draft.position.value })
            }
            onEditEntry={(item) =>
              setEntry({ ...item, revealAt: item.revealAt?.value ?? item.revealAt })
            }
            entry={entry}
            onEntryChange={setEntry}
            onSaveEntry={saveEntry}
            onCancelEntry={() => setEntry(null)}
            onDeleteEntry={async (item) => {
              if (window.confirm('이 상세 항목을 초안에서 삭제할까요?'))
                await change('delete', `${kind}/${selected}/entries/${item.entryId}`)
            }}
            onRelationChange={async (relationId, body) =>
              change(
                relationId ? 'put' : 'post',
                `relations${relationId ? `/${relationId}` : ''}`,
                body,
              )
            }
            onRelationDelete={async (relationId) => {
              if (window.confirm('이 관계를 초안에서 삭제할까요?'))
                await change('delete', `relations/${relationId}`)
            }}
            onDelete={async () => {
              if (
                window.confirm('이 항목을 초안에서 삭제할까요? 연결된 관계도 함께 삭제됩니다.') &&
                (await change('delete', `${kind}/${selected}`))
              )
                setSelected(null)
            }}
          />
        )}
        {form && !selected && (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center bg-text-primary/35 px-9 backdrop-blur-[1.5px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !busy) setForm(null)
            }}
          >
            <form className="w-full max-w-[318px] rounded-xl bg-surface p-6" onSubmit={saveProfile}>
              <h2 className="text-title font-bold">기본 정보 등록</h2>
              <div className="mt-3">
                <WikiCharacterImagePicker
                  label={kind === 'characters' ? '인물' : '단체'}
                  disabled={busy}
                  onFileSelected={(file) => setForm((current) => ({ ...current, imageFile: file }))}
                />
              </div>
              {error && (
                <p className="mt-2 text-caption text-red-error" role="alert">
                  {error}
                </p>
              )}
              <label className="mt-3 block text-caption text-text-muted">
                이름
                <input
                  autoFocus
                  className="mt-1 block h-[37px] w-full rounded bg-control-neutral px-2.5 text-caption text-text-primary outline-none placeholder:text-text-muted"
                  maxLength={100}
                  placeholder="이름을 입력하세요."
                  required
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              {kind === 'characters' && (
                <label className="relative mt-3 block text-caption text-text-muted">
                  소속
                  <input
                    className="mt-1 block h-[37px] w-full rounded bg-control-neutral px-2.5 text-caption text-text-primary outline-none placeholder:text-text-muted"
                    placeholder="검색"
                    value={affiliation}
                    onChange={(event) => {
                      setAffiliation(event.target.value)
                      setAffiliationId(null)
                    }}
                  />
                  {affiliation && (
                    <ul className="absolute top-[53px] right-0 left-0 z-10 max-h-24 overflow-y-auto rounded bg-surface py-1 text-caption text-text-primary shadow-md">
                      {(draft.organizations ?? [])
                        .filter(isVisibleItem)
                        .map((item) => ({
                          ...item,
                          name: visibleProfiles(item)[0]?.name || item.name,
                        }))
                        .filter((item) => item.name?.includes(affiliation))
                        .map((item) => (
                          <li key={item.entityId ?? item.organizationId}>
                            <button
                              className="w-full px-2.5 py-1 text-left hover:bg-control-neutral"
                              type="button"
                              onClick={() => {
                                setAffiliation(item.name)
                                setAffiliationId(item.entityId ?? item.organizationId)
                              }}
                            >
                              {item.name}
                            </button>
                          </li>
                        ))}
                    </ul>
                  )}
                </label>
              )}
              {kind === 'characters' && (
                <label className="mt-3 block text-caption text-text-muted">
                  성향
                  <input
                    className="mt-1 block h-[37px] w-full rounded bg-control-neutral px-2.5 text-caption text-text-primary outline-none placeholder:text-text-muted"
                    placeholder="성향을 입력하세요"
                    value={form.personality}
                    onChange={(event) => setForm({ ...form, personality: event.target.value })}
                  />
                </label>
              )}
              {kind === 'characters' && (
                <fieldset className="mt-3">
                  <legend className="text-caption text-text-muted">비중</legend>
                  <div className="mt-1 flex h-[37px] items-center justify-between rounded px-2.5 text-caption">
                    {['주인공', '주연', '조연', '단역', '엑스트라'].map((role) => (
                      <label
                        key={role}
                        className={
                          form.role === role ? 'font-bold text-teal-strong' : 'text-text-muted'
                        }
                      >
                        <input
                          className="sr-only"
                          type="radio"
                          name="role"
                          value={role}
                          checked={form.role === role}
                          onChange={(event) => setForm({ ...form, role: event.target.value })}
                        />
                        {role}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {kind === 'characters' && (
                <fieldset className="mt-3">
                  <legend className="text-caption text-text-muted">성별</legend>
                  <div className="mt-1 flex h-[37px] items-center justify-between rounded px-2.5 text-caption">
                    {['남성', '여성', '인외', '기타'].map((gender) => (
                      <label
                        key={gender}
                        className={
                          form.gender === gender ? 'font-bold text-teal-strong' : 'text-text-muted'
                        }
                      >
                        <input
                          className="sr-only"
                          type="radio"
                          name="gender"
                          value={gender}
                          checked={form.gender === gender}
                          onChange={(event) => setForm({ ...form, gender: event.target.value })}
                        />
                        {gender}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <label className="mt-3 flex items-center justify-center gap-3 text-label whitespace-nowrap text-text-secondary">
                <span className="shrink-0">기준 {unit}</span>
                <input
                  className="h-7 w-14 shrink-0 rounded bg-control-neutral text-center text-caption text-text-primary outline-none"
                  type="number"
                  min="0"
                  max={draft.position.value}
                  required
                  value={form.revealAt}
                  onChange={(event) => setForm({ ...form, revealAt: event.target.value })}
                />
                <span className="shrink-0">{unit}</span>
              </label>
              <Button
                className="mt-4"
                height="38px"
                text={busy ? '추가 중...' : `${kind === 'characters' ? '인물' : '단체'} 추가`}
                disabled={busy}
                type="submit"
              />
              <button
                className="mt-3 w-full text-label text-text-secondary"
                type="button"
                disabled={busy}
                onClick={() => setForm(null)}
              >
                취소
              </button>
            </form>
          </div>
        )}
        {form && selected && (
          <form className="mt-5 space-y-4" onSubmit={saveProfile}>
            <h2 className="text-body-lg font-bold">
              {selected
                ? form.profileId
                  ? '기본 정보 수정'
                  : '화수별 기본 정보 추가'
                : '새 항목 추가'}
            </h2>
            <WikiCharacterImagePicker
              label={kind === 'characters' ? '인물' : '단체'}
              disabled={busy}
              onFileSelected={(file) => setForm((current) => ({ ...current, imageFile: file }))}
            />
            <label className="block text-label">
              이름
              <input
                className={`${field} mt-1`}
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label className="block text-label">
              설명
              <textarea
                className={`${field} mt-1`}
                maxLength={5000}
                value={form.description || ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>
            {kind === 'characters' && (
              <label className="block text-label">
                역할
                <input
                  className={`${field} mt-1`}
                  value={form.role || ''}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                />
              </label>
            )}
            {kind === 'characters' && (
              <>
                <label className="block text-label">
                  성향
                  <input
                    className={`${field} mt-1`}
                    value={form.personality || ''}
                    onChange={(e) => setForm({ ...form, personality: e.target.value })}
                  />
                </label>
                <label className="block text-label">
                  성별
                  <select
                    className={`${field} mt-1`}
                    value={form.gender || ''}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  >
                    <option value="">선택 안 함</option>
                    {form.gender && !['남성', '여성', '인외', '기타'].includes(form.gender) && (
                      <option value={form.gender}>{form.gender}</option>
                    )}
                    {['남성', '여성', '인외', '기타'].map((gender) => (
                      <option key={gender} value={gender}>
                        {gender}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label className="block text-label">
              공개 지점 ({unit})
              <input
                className={`${field} mt-1`}
                type="number"
                min="0"
                max={maximumPosition}
                max={draft.position.value}
                required
                value={form.revealAt}
                onChange={(e) => setForm({ ...form, revealAt: e.target.value })}
              />
            </label>
            <p className="mt-2 text-caption text-text-secondary">
              {maximumPosition
                ? `전체 ${maximumPosition.toLocaleString('ko-KR')}${unit}`
                : `전체 ${unit === '화' ? '회차' : '페이지'} 정보가 없어요.`}
            </p>
            <Button text={busy ? '저장 중...' : '저장'} disabled={busy} type="submit" />
            <button
              type="button"
              className="w-full text-label text-text-secondary"
              onClick={() => setForm(null)}
            >
              취소
            </button>
          </form>
        )}
      </div>
      {!form && (
        <div className="sticky bottom-0 z-10 bg-surface px-5 pt-2.5 pb-3.5">
          <Button
            text={busy ? '제출 중...' : '검수 제출'}
            disabled={
              busy ||
              Boolean(entry) ||
              !((draft.characters?.length || 0) + (draft.organizations?.length || 0))
            }
            onClick={submit}
          />
          <div className="mt-1.5 flex items-center justify-center gap-2 text-caption text-text-secondary">
            <button type="button" disabled={busy || Boolean(entry)} onClick={discardDraft}>
              저장 안 함
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              disabled={busy || Boolean(entry)}
              onClick={() =>
                navigate(`${ROUTES.WIKI}/${draft.bookId}${preview ? '?preview' : ''}`, {
                  replace: true,
                })
              }
            >
              임시 저장 후 돌아가기
            </button>
          </div>
        </div>
      )}
      {positionInput !== null && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-text-primary/35 px-9">
          <form
            className="w-full max-w-[318px] rounded-xl bg-surface p-6 shadow-xl"
            onSubmit={changePosition}
          >
            <h2 className="text-title font-bold">읽은 지점 설정</h2>
            <p className="mt-2 text-label text-text-secondary">
              설정한 지점까지 공개된 위키 내용을 보여줘요.
            </p>
            {error && (
              <p className="mt-2 text-caption text-red-error" role="alert">
                {error}
              </p>
            )}
            <label className="mt-5 flex items-center gap-2 text-body whitespace-nowrap">
              <input
                aria-label="읽은 지점"
                className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-body"
                type="number"
                min="0"
                required
                value={positionInput}
                onChange={(event) => setPositionInput(event.target.value)}
              />
              <span className="shrink-0">{unit}</span>
            </label>
            <Button
              className="mt-5"
              type="submit"
              text={busy ? '변경 중...' : '진도 변경'}
              disabled={busy}
            />
            <button
              className="mt-3 w-full text-label text-text-secondary"
              type="button"
              disabled={busy}
              onClick={() => setPositionInput(null)}
            >
              취소
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

export default WikiDraftPage
