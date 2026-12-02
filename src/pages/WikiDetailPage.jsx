import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/common-ui'
import { BookContext } from '@/components/BookContext'
import { Header } from '@/components/layout/Header'
import { ReadingPositionDialog } from '@/features/wiki/components/ReadingPositionDialog'
import { WikiPersonDetail } from '@/features/wiki/components/WikiPersonDetail'
import { ROUTES } from '@/constants/routes'
import {
  invalidateCreditQueries,
  invalidateReadingQueries,
  invalidateSubmissionQueries,
} from '@/lib/query-client'
import {
  createWikiDraft,
  getBookWiki,
  getBook,
  getMyWikiDrafts,
  getShelfBook,
  getWikiEntities,
  getWikiEntity,
  updateShelfProgress,
  getConversations,
  getConversation,
  getConversationMessages,
  askWikiQuestion,
  getWikiQuestion,
  WikiOrganizationDetail,
  GroupImage,
} from '@/features/wiki'
import { previewGroupResponse, previewPersonResponse } from '@/features/wiki/previewWiki'
import { RelationshipMap, WikiEntityPageSkeleton, WikiImage } from '@/features/wiki'
import {
  WikiEntityListSkeleton,
  WikiEntityDetailSkeleton,
} from '@/features/wiki/components/WikiEntitySkeleton'
import { sortCharactersByRole } from '@/features/wiki/sortCharacters'
import { WikiChat } from '@/features/wiki/components/WikiChat'
import { isChatHistorySafe } from '@/features/wiki/chatHistory'
import '@/features/wiki/components/wiki-chat.css'

const samples = { characters: previewPersonResponse, organizations: previewGroupResponse }
const metadataExists = (data) => data?.exists === true

/** 서재 도서의 공개 위키를 현재 독서 지점에 맞춰 보여준다. */
const WikiDetailPage = () => {
  const { wikiId: bookId } = useParams()
  const { search, state } = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const preview = import.meta.env.DEV && new URLSearchParams(search).has('preview')
  const [kind, setKind] = useState(state?.initialTab === 'relations' ? 'relations' : 'characters')
  const [selected, setSelected] = useState(null)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [confirmed, setConfirmed] = useState(Boolean(state?.positionConfirmed))
  const [positionInput, setPositionInput] = useState(null)
  const [previewPosition, setPreviewPosition] = useState(
    state?.position ?? { unit: 'EPISODE', value: 32 },
  )
  const [sort, setSort] = useState('importance')
  const [chatMode, setChatMode] = useState('closed')
  const [conversationId, setConversationId] = useState(null)
  const [conversationTitle, setConversationTitle] = useState('')
  const chatGeneration = useRef(0)
  const pendingQuestion = useRef(null)
  const chatHistoryLoaded = useRef(false)
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [chatBusy, setChatBusy] = useState(false)
  const [chatLoading, setChatLoading] = useState(!preview && !!bookId)
  const [chatHistoryAttempt, setChatHistoryAttempt] = useState(0)
  const [chatError, setChatError] = useState('')
  const [chatRetryable, setChatRetryable] = useState(false)
  const shelf = useQuery({
    queryKey: ['wiki', 'book', bookId],
    queryFn: ({ signal }) => getShelfBook(bookId, signal),
    enabled: !preview,
    retry: false,
  })
  const book = preview ? (state?.book ?? { title: '애주가의 절주 일기' }) : shelf.data?.book
  const position = preview ? previewPosition : shelf.data?.currentPosition
  const positionUnit = position?.unit
  const positionValue = position?.value
  useEffect(() => {
    if (
      preview ||
      !bookId ||
      !positionUnit ||
      !Number.isFinite(positionValue) ||
      shelf.isFetching ||
      shelf.isError
    )
      return undefined
    let active = true
    const generation = chatGeneration.current
    const loadHistory = async () => {
      try {
        const page = await getConversations(bookId)
        const latest = page.items?.[0]
        if (latest) {
          let cursor
          const all = []
          do {
            const result = await getConversationMessages(latest.conversationId, cursor)
            all.push(...(result.items ?? []))
            cursor = result.hasNext ? result.nextCursor : null
            if (result.hasNext && !cursor) throw new Error('INVALID_MESSAGE_CURSOR')
          } while (cursor)
          if (!active || generation !== chatGeneration.current) return
          if (
            isChatHistorySafe(all, { unit: positionUnit, value: positionValue }) &&
            all.some((message) => message.role?.toUpperCase() === 'USER')
          ) {
            setMessages(all)
            setConversationId(latest.conversationId)
            setConversationTitle(latest.title?.trim() || '')
            setChatMode((mode) => (mode === 'closed' ? mode : 'conversation'))
          }
        }
        if (active && generation === chatGeneration.current) chatHistoryLoaded.current = true
      } catch {
        if (active && generation === chatGeneration.current)
          setChatError('대화를 불러오지 못했어요.')
      } finally {
        if (active && generation === chatGeneration.current) setChatLoading(false)
      }
    }
    void loadHistory()
    return () => {
      active = false
    }
  }, [
    bookId,
    preview,
    chatHistoryAttempt,
    positionUnit,
    positionValue,
    shelf.isFetching,
    shelf.isError,
  ])
  const bookDetail = useQuery({
    queryKey: ['book', bookId],
    queryFn: ({ signal }) => getBook(bookId, signal),
    enabled: !preview && !!bookId,
    retry: false,
  })
  const wiki = useQuery({
    queryKey: ['wiki', 'metadata', bookId, position?.unit, position?.value],
    queryFn: () => getBookWiki({ bookId, positionValue: position?.value }),
    enabled: !preview && !!book && confirmed,
    retry: false,
  })
  const listKey = [
    'wiki',
    'entities',
    bookId,
    kind,
    position?.unit,
    position?.value,
    wiki.data?.version,
  ]
  const list = useInfiniteQuery({
    queryKey: listKey,
    queryFn: ({ pageParam, signal }) =>
      getWikiEntities({ bookId, kind, positionValue: position?.value, cursor: pageParam, signal }),
    initialPageParam: undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    enabled:
      !preview &&
      !!book &&
      !wiki.isFetching &&
      wiki.data?.exists === true &&
      kind !== 'relations' &&
      !(kind === 'characters' && sort === 'importance'),
    retry: false,
  })
  const ranked = useQuery({
    queryKey: [
      'wiki',
      'characters-ranked',
      bookId,
      position?.unit,
      position?.value,
      wiki.data?.version,
    ],
    queryFn: async ({ signal }) => {
      const all = []
      let cursor
      do {
        const page = await getWikiEntities({
          bookId,
          kind: 'characters',
          positionValue: position.value,
          cursor,
          signal,
        })
        all.push(...(page.items ?? []))
        cursor = page.hasNext ? page.nextCursor : null
        if (page.hasNext && !cursor) throw new Error('INVALID_CHARACTER_CURSOR')
      } while (cursor)
      return Promise.all(
        all.map(async (item) => {
          const detail = await getWikiEntity({
            bookId,
            kind: 'characters',
            entityId: item.entityId,
            positionValue: position.value,
            signal,
          })
          return { ...item, ...detail, imageUrl: detail.imageUrl || item.imageUrl }
        }),
      )
    },
    enabled:
      !preview &&
      confirmed &&
      !wiki.isFetching &&
      wiki.data?.exists === true &&
      kind === 'characters' &&
      sort === 'importance',
    retry: false,
  })
  const detail = useQuery({
    queryKey: [
      'wiki',
      'entity',
      bookId,
      kind,
      selected,
      position?.unit,
      position?.value,
      wiki.data?.version,
    ],
    queryFn: ({ signal }) =>
      getWikiEntity({ bookId, kind, entityId: selected, positionValue: position?.value, signal }),
    initialData: () =>
      kind === 'characters' ? ranked.data?.find((item) => item.entityId === selected) : undefined,
    initialDataUpdatedAt: () => ranked.dataUpdatedAt,
    enabled: !preview && !!selected,
    retry: false,
  })
  const useRanked = kind === 'characters' && sort === 'importance'
  const loadingList =
    !preview &&
    confirmed &&
    (wiki.isPending ||
      (metadataExists(wiki.data) && (useRanked ? ranked.isPending : list.isPending)))
  const listError = useRanked ? ranked.isError : list.isError
  const items = preview
    ? samples[kind]
      ? [samples[kind]]
      : []
    : useRanked
      ? sortCharactersByRole(ranked.data ?? [], position)
      : (list.data?.pages.flatMap((page) => page.items ?? []) ?? [])
          .slice()
          .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'ko'))
  const cachedItems = (type) =>
    queryClient
      .getQueryData([
        'wiki',
        'entities',
        bookId,
        type,
        position?.unit,
        position?.value,
        wiki.data?.version,
      ])
      ?.pages.flatMap((page) => page.items ?? []) ?? []
  const characters = [...(ranked.data ?? []), ...cachedItems('characters')]
  const organizations = cachedItems('organizations')
  const summary = (kind === 'characters' ? characters : organizations).find(
    (item) => item.entityId === selected,
  )
  const entity = preview
    ? samples[kind]
    : detail.data && {
        ...summary,
        ...detail.data,
        imageUrl: detail.data.imageUrl || summary?.imageUrl,
      }
  const unit = position?.unit === 'PAGE' ? '페이지' : '화'
  const metadata = wiki.data && typeof wiki.data === 'object' ? wiki.data : null
  const isMissing = metadata?.exists === false
  const canContribute = preview || isMissing || (metadata?.wikiId && metadata?.version != null)
  const contribute = async () => {
    if (preview)
      return navigate(`${ROUTES.WIKI_DRAFT.replace(':draftId', 'preview')}?preview`, {
        state: { book },
      })
    setCreating(true)
    setCreateError('')
    try {
      const mode = isMissing ? 'CREATE' : 'UPDATE'
      let cursor
      let existing
      do {
        const page = await getMyWikiDrafts({ bookId, cursor })
        existing = page.items?.find((item) => item.status === 'DRAFT' && item.mode === mode)
        cursor = !existing && page.hasNext ? page.nextCursor : null
        if (!existing && page.hasNext && !cursor) throw new Error('INVALID_DRAFT_CURSOR')
      } while (cursor)
      if (existing) {
        navigate(ROUTES.WIKI_DRAFT.replace(':draftId', existing.draftId), { state: { book } })
        return
      }
      const result = await createWikiDraft({
        bookId,
        position,
        mode,
        wikiId: metadata?.wikiId,
        baseWikiVersion: metadata?.version,
      })
      if (!result.data?.draftId) throw new Error('초안 ID가 없습니다.')
      invalidateSubmissionQueries()
      navigate(ROUTES.WIKI_DRAFT.replace(':draftId', result.data.draftId), { state: { book } })
    } catch {
      setCreateError('초안을 만들지 못했어요. 다시 시도해 주세요.')
      setCreating(false)
    }
  }

  const changePosition = async (event) => {
    event.preventDefault()
    const value = Number(positionInput ?? position.value)
    if (!Number.isInteger(value) || value < 0 || creating) return
    setCreating(true)
    setCreateError('')
    try {
      if (preview) setPreviewPosition({ ...position, value })
      else {
        const changed = await updateShelfProgress(bookId, { ...position, value })
        if (changed || value !== position.value) invalidateReadingQueries(bookId)
      }
      setConfirmed(true)
      setPositionInput(null)
      chatGeneration.current += 1
      pendingQuestion.current = null
      chatHistoryLoaded.current = false
      setChatLoading(!preview && !!bookId)
      setChatHistoryAttempt((attempt) => attempt + 1)
      setChatRetryable(false)
      setConversationId(null)
      setConversationTitle('')
      setMessages([])
      setChatError('')
      setChatBusy(false)
      setChatMode('closed')
    } catch (error) {
      setCreateError(
        error.message === 'PROGRESS_ETAG_MISSING'
          ? '서재 진도 버전을 확인할 수 없어요. 다시 불러온 뒤 시도해 주세요.'
          : '진도를 변경하지 못했어요. 다시 시도해 주세요.',
      )
    } finally {
      setCreating(false)
    }
  }

  const openChat = () => {
    setChatMode(messages.length || pendingQuestion.current ? 'conversation' : 'compose')
    if (!preview && !chatHistoryLoaded.current && !chatLoading && !chatBusy) {
      setChatError('')
      setChatLoading(true)
      setChatHistoryAttempt((attempt) => attempt + 1)
    }
  }
  const startNewChat = () => {
    if (chatBusy || pendingQuestion.current) return
    chatGeneration.current += 1
    setConversationId(null)
    setConversationTitle('')
    setMessages([])
    setQuestion('')
    setChatError('')
    chatHistoryLoaded.current = true
    setChatMode('compose')
  }
  const runQuestion = async (pending) => {
    const { generation } = pending
    setChatBusy(true)
    setChatError('')
    setChatRetryable(false)
    try {
      if (!pending.accepted) {
        const accepted = await askWikiQuestion(pending.body, pending.key)
        invalidateCreditQueries()
        if (generation !== chatGeneration.current) return
        pending.accepted = accepted
        setConversationId(accepted.conversationId)
        if (!pending.body.conversationId && accepted.conversationId) {
          void getConversation(accepted.conversationId)
            .then((conversation) => {
              if (generation === chatGeneration.current && conversation.title?.trim())
                setConversationTitle(conversation.title.trim())
            })
            .catch(() => {})
        }
      }
      let result
      for (let i = 0; i < 60; i++) {
        result = await getWikiQuestion(pending.accepted.questionId)
        if (
          result.answer ||
          result.error ||
          ['FAILED', 'COMPLETED', 'SUCCEEDED'].includes(result.status)
        )
          invalidateCreditQueries()
        if (generation !== chatGeneration.current) return
        if (
          result.answer ||
          result.error ||
          ['FAILED', 'COMPLETED', 'SUCCEEDED'].includes(result.status)
        )
          break
        await new Promise((resolve) => setTimeout(resolve, 2000))
      }
      if (result?.error || result?.status === 'FAILED') {
        pendingQuestion.current = null
        setQuestion(pending.body.question)
        setChatError('답변 생성에 실패했어요. 질문을 다시 보내 주세요.')
        return
      }
      if (!result?.answer) throw new Error('답변 확인 대기')
      pendingQuestion.current = null
      setMessages((items) => [
        ...items,
        { role: 'ASSISTANT', content: result.answer, appliedPosition: result.appliedPosition },
      ])
    } catch (error) {
      if (generation === chatGeneration.current) {
        const status = error.response?.status
        if (
          !pending.accepted &&
          status >= 400 &&
          status < 500 &&
          status !== 408 &&
          status !== 429
        ) {
          pendingQuestion.current = null
          setQuestion(pending.body.question)
          setChatError(
            error.response?.data?.error?.code === 'INSUFFICIENT_CREDITS'
              ? 'AI 토큰이 부족해요.'
              : '질문을 보내지 못했어요. 다시 시도해 주세요.',
          )
        } else {
          setChatRetryable(true)
          setChatError('답변 상태를 확인하지 못했어요. 다시 확인해 주세요.')
        }
      }
    } finally {
      if (generation === chatGeneration.current) setChatBusy(false)
    }
  }
  const sendQuestion = async (event) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || chatBusy || chatLoading || pendingQuestion.current) return
    setChatMode('conversation')
    setQuestion('')
    setMessages((items) => [
      ...items,
      { role: 'USER', content: text, messageId: crypto.randomUUID() },
    ])
    if (preview) {
      setMessages((items) => [
        ...items,
        { role: 'ASSISTANT', content: '미리보기 답변입니다.', appliedPosition: position },
      ])
      return
    }
    const pending = {
      generation: chatGeneration.current,
      body: { bookId, position, question: text, ...(conversationId ? { conversationId } : {}) },
      key: crypto.randomUUID(),
    }
    pendingQuestion.current = pending
    await runQuestion(pending)
  }

  if (!preview && shelf.isPending) return <WikiEntityPageSkeleton />
  if (!preview && shelf.isError)
    return (
      <div className="px-5 py-8 text-body" role="alert">
        도서를 불러오지 못했어요.{' '}
        <button className="text-teal-strong" onClick={() => shelf.refetch()} type="button">
          다시 시도
        </button>
      </div>
    )

  return (
    <div className="mx-auto w-full max-w-[390px] pb-10">
      <Header
        showBackButton={Boolean(selected)}
        onBack={() => setSelected(null)}
        rightContent={
          <div className="flex gap-4">
            <button
              type="button"
              disabled={!canContribute || isMissing || creating}
              onClick={contribute}
            >
              위키 수정
            </button>
            <button
              type="button"
              disabled={chatBusy || !position}
              onClick={() => setPositionInput(String(position.value))}
            >
              진도 변경
            </button>
          </div>
        }
      />
      <div className="px-5 pt-3">
        {!selected && (
          <BookContext
            title={book?.title}
            coverImageSrc={book?.coverUrl}
            accentText={position ? `${position.value}${unit}까지 읽음` : '읽기 지점 정보 없음'}
            captionText="스포일러 보호 중"
            captionSize="label"
          />
        )}
        {selected ? (
          <section>
            {!preview && detail.isPending && <WikiEntityDetailSkeleton />}
            {!preview && detail.isError && (
              <p className="mt-5 text-body" role="alert">
                내용을 불러오지 못했어요.{' '}
                <button className="text-teal-strong" onClick={() => detail.refetch()} type="button">
                  다시 시도
                </button>
              </p>
            )}
            {entity &&
              position &&
              (kind === 'characters' ? (
                <WikiPersonDetail
                  key={selected}
                  entity={entity}
                  position={position}
                  characters={characters}
                />
              ) : (
                <WikiOrganizationDetail
                  key={selected}
                  entity={entity}
                  position={position}
                  characters={characters}
                  organizations={organizations}
                />
              ))}
          </section>
        ) : (
          <section className="mt-7">
            <div className="mt-3 grid grid-cols-3 gap-2" role="tablist" aria-label="위키 유형">
              {[
                ['characters', '인물'],
                ['organizations', '단체'],
              ].map(([value, label]) => (
                <button
                  aria-selected={kind === value}
                  className={`h-9 rounded-lg text-label font-medium ${kind === value ? 'bg-teal-selected text-white' : 'bg-control-neutral text-text-secondary'}`}
                  key={value}
                  onClick={() => setKind(value)}
                  role="tab"
                  type="button"
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                className={`h-9 rounded-lg text-label font-medium ${kind === 'relations' ? 'bg-teal-selected text-white' : 'bg-control-neutral text-text-secondary'}`}
                role="tab"
                aria-selected={kind === 'relations'}
                onClick={() => setKind('relations')}
              >
                관계도
              </button>
            </div>
            {kind === 'relations' ? (
              <div className="mt-4">
                <RelationshipMap
                  bookId={bookId}
                  position={position}
                  preview={preview}
                  wikiVersion={wiki.data?.version}
                />
              </div>
            ) : (
              <>
                <h2 className="mt-6 text-title font-bold">
                  {kind === 'characters'
                    ? '등장인물'
                    : kind === 'organizations'
                      ? '단체'
                      : '관계도'}
                </h2>
                {kind === 'characters' && (
                  <div className="mt-2 flex gap-3 text-caption text-text-secondary">
                    {[
                      ['name', '이름순'],
                      ['importance', '중요도 순'],
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={sort === value}
                        className={sort === value ? 'font-bold text-teal-strong' : ''}
                        onClick={() => setSort(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                {loadingList && <WikiEntityListSkeleton kind={kind} />}
                {!preview && wiki.isError && (
                  <p role="alert" className="mt-6 text-body">
                    위키를 불러오지 못했어요.{' '}
                    <button
                      type="button"
                      className="text-teal-strong"
                      onClick={() => wiki.refetch()}
                    >
                      다시 시도
                    </button>
                  </p>
                )}
                {!preview && listError && (
                  <p className="mt-6 text-body" role="alert">
                    목록을 불러오지 못했어요.{' '}
                    <button
                      className="text-teal-strong"
                      onClick={() => (useRanked ? ranked.refetch() : list.refetch())}
                      type="button"
                    >
                      다시 시도
                    </button>
                  </p>
                )}
                {!loadingList &&
                  !listError &&
                  !wiki.isError &&
                  (preview || isMissing || (useRanked ? ranked.isSuccess : list.isSuccess)) &&
                  items.length === 0 && (
                    <p className="mt-6 text-body text-text-secondary">
                      아직 등록된 {kind === 'characters' ? '인물' : '단체'}이 없어요.
                    </p>
                  )}
                <ul
                  className={
                    kind === 'organizations'
                      ? 'mt-4 grid grid-cols-2 gap-3'
                      : 'mt-3 divide-y divide-border'
                  }
                >
                  {!loadingList &&
                    !listError &&
                    items.map((item) => (
                      <li key={item.entityId}>
                        <button
                          className={
                            kind === 'organizations'
                              ? 'w-full text-left'
                              : 'flex min-h-16 w-full items-center gap-3 py-2 text-left'
                          }
                          onClick={() => setSelected(item.entityId)}
                          type="button"
                        >
                          {kind === 'organizations' ? (
                            <>
                              <GroupImage imageUrl={item.imageUrl} />
                              <span className="mt-2 block text-body font-medium">{item.name}</span>
                              {item.description && (
                                <span className="mt-1 block truncate text-caption text-text-secondary">
                                  {item.description}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-control-neutral">
                                {item.imageUrl && (
                                  <WikiImage
                                    className="size-full object-cover"
                                    src={item.imageUrl}
                                  />
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-body font-medium">
                                  {item.name}
                                </span>
                                <span className="block truncate text-label leading-[1.125rem] text-text-secondary">
                                  {item.description}
                                </span>
                              </span>
                              <span className="text-text-secondary">›</span>
                            </>
                          )}
                        </button>
                      </li>
                    ))}
                </ul>
                {!preview && !useRanked && list.isFetchingNextPage && (
                  <WikiEntityListSkeleton kind={kind} />
                )}
                {!preview && !useRanked && list.hasNextPage && !list.isFetchingNextPage && (
                  <button
                    className="mt-3 w-full rounded-lg border border-border p-3 text-label"
                    disabled={list.isFetchingNextPage}
                    onClick={async () => {
                      const result = await list.fetchNextPage()
                      if (result.error?.response?.data?.error?.code === 'INVALID_CURSOR') {
                        await wiki.refetch()
                        await queryClient.resetQueries({ queryKey: listKey, exact: true })
                      }
                    }}
                    type="button"
                  >
                    {list.isFetchingNextPage ? '불러오는 중' : '더 보기'}
                  </button>
                )}
                {!isMissing && (
                  <button
                    type="button"
                    onClick={contribute}
                    className="mt-5 w-full rounded-lg bg-teal-subtle p-3 text-left text-caption text-teal-strong"
                  >
                    위키 정보 업데이트에 기여하기 ›
                  </button>
                )}
                {createError && (
                  <p className="mt-2 text-caption text-red-error" role="alert">
                    {createError}
                  </p>
                )}
                {!canContribute && !wiki.isPending && (
                  <p className="mt-2 text-caption text-text-secondary">
                    위키 편집에 필요한 정보를 불러오지 못했어요.
                  </p>
                )}
              </>
            )}
          </section>
        )}
      </div>
      {confirmed && (preview || metadata?.exists) && (
        <WikiChat
          mode={chatMode}
          onOpen={openChat}
          onModeChange={setChatMode}
          messages={messages}
          title={conversationTitle}
          question={question}
          onQuestionChange={setQuestion}
          onSubmit={sendQuestion}
          busy={chatBusy || chatLoading}
          loading={chatLoading}
          onNewChat={startNewChat}
          error={chatError}
          retryable={chatRetryable}
          onRetry={() => pendingQuestion.current && runQuestion(pendingQuestion.current)}
        />
      )}
      {(!confirmed || positionInput !== null) && position && (
        <ReadingPositionDialog
          title={book?.title}
          unit={unit}
          maximum={
            bookDetail.data?.positionUnit === position.unit
              ? Number(bookDetail.data?.totalUnits) || undefined
              : undefined
          }
          value={positionInput ?? position.value}
          onChange={setPositionInput}
          onSubmit={changePosition}
          onCancel={() => {
            if (!confirmed && !(position.value > 0)) {
              navigate(ROUTES.WIKI)
              return
            }
            setPositionInput(null)
            setCreateError('')
            setConfirmed(true)
          }}
          busy={creating}
          error={createError}
          submitText={creating ? '변경 중...' : confirmed ? '진도 변경' : '위키 보기'}
        />
      )}
      {confirmed && isMissing && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-text-primary/35 px-9">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="missing-title"
            className="w-full max-w-[318px] rounded-xl bg-surface p-6 shadow-xl"
          >
            <h2 id="missing-title" className="text-title font-bold">
              등록된 위키가 없어요!
            </h2>
            <p className="mt-1 text-label text-text-secondary">
              읽으면서 채워나가면 AI 토큰을 받을 수 있어요.
            </p>
            <p className="mt-5 text-body font-medium">{book?.title}</p>
            {createError && (
              <p role="alert" className="mt-3 text-caption text-red-error">
                {createError}
              </p>
            )}
            <Button
              className="mt-5"
              text={creating ? '준비 중...' : '위키 작성하기'}
              disabled={creating}
              onClick={contribute}
            />
            <button
              type="button"
              className="mt-2 w-full py-2 text-label"
              onClick={() => navigate(ROUTES.WIKI)}
            >
              돌아가기
            </button>
          </section>
        </div>
      )}
    </div>
  )
}

export default WikiDetailPage
