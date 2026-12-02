import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useIsLoggedIn, useAuth } from '@/features/auth'
import {
  editWikiDraft,
  getMyWikiDrafts,
  getWikiDraft,
  planWikiImport,
  planWikiRelations,
  uploadWikiDraftAsset,
} from '@/features/wiki'

const example = JSON.stringify(
  [
    {
      type: 'character',
      name: '예시 인물',
      at: 3,
      gender: '남성',
      role: '조연',
      personality: '차분하다',
      imageAssetId: null,
      description: '첫 등장 시점의 정보',
      profiles: [{ at: 20, description: '20화부터 공개할 정보' }],
      events: [{ at: 5, content: '5화에 발생한 사건' }],
    },
    {
      type: 'organization',
      name: '예시 단체',
      at: 5,
      description: '단체의 초기 정보',
      events: [{ at: 10, content: '단체의 주요 행적' }],
    },
  ],
  null,
  2,
)
const field =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-body text-text-primary'
const relationExample = JSON.stringify(
  [
    {
      from: { type: 'character', name: '예시 인물' },
      to: { type: 'character', name: '다른 인물' },
      type: 'FRIENDLY',
      at: 10,
      description: '서로 돕는 관계',
    },
    {
      from: { type: 'character', name: '예시 인물' },
      to: { type: 'organization', name: '예시 단체' },
      type: 'AFFILIATION',
      at: 10,
      description: '소속 구성원',
    },
  ],
  null,
  2,
)

/** 개발 환경에서 자신의 위키 초안을 선택하고 여러 항목을 순서대로 입력한다. */
const DevAdminPage = () => {
  const loggedIn = useIsLoggedIn({ persistPreview: false })
  const authStatus = useAuth((state) => state.status)
  const [drafts, setDrafts] = useState([])
  const [draftId, setDraftId] = useState('')
  const [draft, setDraft] = useState(null)
  const [input, setInput] = useState(example)
  const [tasks, setTasks] = useState([])
  const [relationInput, setRelationInput] = useState(relationExample)
  const [relationTasks, setRelationTasks] = useState([])
  const [imageFiles, setImageFiles] = useState([])
  const [imageResults, setImageResults] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [hasNext, setHasNext] = useState(false)

  useEffect(() => {
    if (!loggedIn) return
    getMyWikiDrafts({ limit: 100 })
      .then((page) => {
        setDrafts(page.items ?? [])
        setHasNext(Boolean(page.hasNext))
      })
      .catch(() => setError('초안 목록을 불러오지 못했어요. 로그인 상태를 확인해 주세요.'))
  }, [loggedIn])

  const openDraft = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    setTasks([])
    setRelationTasks([])
    setDraft(null)
    try {
      const result = await getWikiDraft(draftId.trim())
      if (!result.etag) throw new Error('초안 버전을 확인하지 못했어요.')
      setDraft(result.data)
    } catch {
      setError('초안을 열지 못했어요. 초안 ID와 로그인 상태를 확인해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  /** 초안 버전을 매번 이어 받아 여러 이미지를 순서대로 올리고 성공 결과를 보존한다. */
  const uploadImages = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    setTasks([])
    setRelationTasks([])
    let completed = 0
    try {
      const current = await getWikiDraft(draftId.trim())
      if (current.data?.status !== 'DRAFT') throw new Error('편집 가능한 초안만 사용할 수 있어요.')
      if (!current.etag) throw new Error('초안 버전을 확인하지 못했어요.')
      let tag = current.etag
      for (const item of imageFiles) {
        const result = await uploadWikiDraftAsset({
          draftId: draftId.trim(),
          file: item.file,
          etag: tag,
        })
        const assetId = result.data?.assetId
        if (assetId) {
          setImageResults((values) => [
            ...values,
            { filename: item.file.name, imageAssetId: assetId },
          ])
        }
        // 응답을 받은 파일은 재시도하지 않아 중복 업로드를 막는다.
        setImageFiles((values) => values.filter((value) => value.key !== item.key))
        completed += 1
        if (!assetId || !result.etag)
          throw new Error(
            `${item.file.name}: 업로드 응답에 이미지 ID 또는 초안 버전이 없어요. 초안을 확인해 주세요.`,
          )
        tag = result.etag
        setNotice(`이미지 ${completed} / ${imageFiles.length}개 업로드 완료`)
      }
      const updated = await getWikiDraft(draftId.trim())
      setDraft(updated.data)
      setNotice(`이미지 ${completed}개를 업로드했어요. 파일명과 이미지 ID를 복사해 전달해 주세요.`)
    } catch (err) {
      setError(
        `이미지 ${completed}개 업로드 후 중단됐어요. ${err.response?.status === 412 ? '초안 버전이 변경됐습니다. 다시 시도해 주세요.' : err.response?.data?.error?.message || err.message || '업로드에 실패했습니다.'} 응답이 끊긴 경우 마지막 파일이 이미 저장됐을 수 있으니 재시도 전에 초안을 확인해 주세요.`,
      )
    } finally {
      setBusy(false)
    }
  }

  const previewPlan = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    setTasks([])
    try {
      const result = await getWikiDraft(draftId.trim())
      if (!result.etag) throw new Error('초안 버전을 확인하지 못했어요.')
      const plan = planWikiImport(result.data, JSON.parse(input))
      setDraft(result.data)
      setTasks(plan)
      setNotice(
        plan.length
          ? `${plan.length}개 작업을 준비했어요. 저장 전에 내용을 확인해 주세요.`
          : '추가할 항목이 없어요.',
      )
    } catch (err) {
      setError(err.message || '입력 내용을 확인해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    let completed = 0
    try {
      const current = await getWikiDraft(draftId.trim())
      if (!current.etag) throw new Error('초안 버전을 확인하지 못했어요.')
      const plan = planWikiImport(current.data, JSON.parse(input))
      if (JSON.stringify(plan) !== JSON.stringify(tasks))
        throw new Error('초안 내용이 바뀌었어요. 다시 미리보기 해 주세요.')
      let tag = current.etag
      const ids = new Map()
      for (const task of plan) {
        const id = task.entityId ?? ids.get(task.key)
        if (task.type !== 'create' && !id)
          throw new Error(`${task.label}: 대상 ID를 확인하지 못했어요.`)
        const path =
          task.type === 'create'
            ? task.kind
            : `${task.kind}/${encodeURIComponent(id)}/${task.type === 'profile' ? 'profiles' : 'entries'}`
        const result = await editWikiDraft({
          method: 'post',
          draftId: draftId.trim(),
          path,
          body: task.body,
          etag: tag,
        })
        completed += 1
        const createdId =
          result.data?.entityId ?? result.data?.characterId ?? result.data?.organizationId
        if (task.type === 'create') ids.set(task.key, createdId)
        if (!result.etag || (task.type === 'create' && !createdId))
          throw new Error(`${task.label}: 저장 응답에 ID 또는 ETag가 없어요.`)
        tag = result.etag
        setNotice(`${completed} / ${plan.length}개 저장 완료`)
      }
      const updated = await getWikiDraft(draftId.trim())
      setDraft(updated.data)
      setTasks([])
      setRelationTasks([])
      setNotice(`${completed}개 작업을 초안에 저장했어요.`)
    } catch (err) {
      setError(
        `${completed}개 저장 후 중단됐어요. ${err.response?.status === 412 ? '초안 버전이 변경됐습니다.' : err.response?.data?.error?.message || err.message || '저장에 실패했습니다.'} 다시 미리보기로 저장된 내용을 확인해 주세요.`,
      )
      setTasks([])
    } finally {
      setBusy(false)
    }
  }

  const previewRelations = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    setRelationTasks([])
    try {
      const result = await getWikiDraft(draftId.trim())
      if (!result.etag) throw new Error('초안 버전을 확인하지 못했어요.')
      const plan = planWikiRelations(result.data, JSON.parse(relationInput))
      setDraft(result.data)
      setRelationTasks(plan)
      setNotice(plan.length ? `관계 ${plan.length}개를 준비했어요.` : '추가할 관계가 없어요.')
    } catch (err) {
      setError(err.message || '관계 입력을 확인해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  const saveRelations = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    let completed = 0
    try {
      const current = await getWikiDraft(draftId.trim())
      if (!current.etag) throw new Error('초안 버전을 확인하지 못했어요.')
      const plan = planWikiRelations(current.data, JSON.parse(relationInput))
      if (JSON.stringify(plan) !== JSON.stringify(relationTasks))
        throw new Error('초안 내용이 바뀌었어요. 관계를 다시 미리보기 해 주세요.')
      let tag = current.etag
      for (const task of plan) {
        const result = await editWikiDraft({
          method: 'post',
          draftId: draftId.trim(),
          path: 'relations',
          body: task.body,
          etag: tag,
        })
        completed += 1
        if (!result.etag) throw new Error(`${task.label}: 저장 응답에 ETag가 없어요.`)
        tag = result.etag
        setNotice(`관계 ${completed} / ${plan.length}개 저장 완료`)
      }
      const updated = await getWikiDraft(draftId.trim())
      setDraft(updated.data)
      setTasks([])
      setRelationTasks([])
      setNotice(`관계 ${completed}개를 초안에 저장했어요.`)
    } catch (err) {
      setError(
        `관계 ${completed}개 저장 후 중단됐어요. ${err.response?.status === 412 ? '초안 버전이 변경됐습니다.' : err.response?.data?.error?.message || err.message || '저장에 실패했습니다.'} 다시 미리보기로 저장된 내용을 확인해 주세요.`,
      )
      setRelationTasks([])
    } finally {
      setBusy(false)
    }
  }

  if (!loggedIn)
    return (
      <main className="mx-auto max-w-4xl p-6">
        {['unknown', 'checking'].includes(authStatus) ? (
          '로그인 상태를 확인하고 있어요.'
        ) : (
          <Link className="text-teal-strong" to={ROUTES.AUTH_LOGIN}>
            로그인 후 이용해 주세요.
          </Link>
        )}
      </main>
    )

  return (
    <main className="mx-auto min-h-dvh max-w-4xl space-y-6 bg-surface px-5 py-8 text-text-primary">
      <header>
        <Link className="text-label font-bold text-teal-strong" to={ROUTES.ADMIN}>
          ← 관리자 홈
        </Link>
        <h1 className="mt-1 text-headline font-bold">위키 입력 도구</h1>
        <p className="mt-2 text-body text-text-secondary">
          내 초안에 인물·단체와 회차별 프로필, 주요 행적을 차례로 저장합니다. 연결된 서버의 초안에
          실제로 저장됩니다.
        </p>
      </header>
      <section
        className="space-y-3 rounded-xl border border-border p-4"
        aria-labelledby="draft-heading"
      >
        <h2 id="draft-heading" className="text-title font-bold">
          1. 초안 선택
        </h2>
        <label className="block text-label">
          내 초안
          <select
            className={`${field} mt-1`}
            disabled={busy}
            value={draftId}
            onChange={(e) => {
              setDraftId(e.target.value)
              setDraft(null)
              setTasks([])
              setRelationTasks([])
              setImageFiles([])
              setImageResults([])
            }}
          >
            <option value="">초안 선택 또는 아래에 ID 입력</option>
            {drafts.map((item) => (
              <option key={item.draftId} value={item.draftId}>
                {item.bookId} · {item.position?.value}
                {item.position?.unit === 'PAGE' ? '페이지' : '화'} · {item.status}
              </option>
            ))}
          </select>
        </label>
        {hasNext && (
          <p className="text-caption text-text-secondary">
            최근 100개만 표시합니다. 다른 초안은 ID로 열어 주세요.
          </p>
        )}
        <form onSubmit={openDraft} className="flex gap-2">
          <label className="min-w-0 flex-1 text-label">
            초안 ID
            <input
              className={`${field} mt-1`}
              disabled={busy}
              value={draftId}
              onChange={(e) => {
                setDraftId(e.target.value)
                setDraft(null)
                setTasks([])
                setRelationTasks([])
                setImageFiles([])
                setImageResults([])
              }}
              required
            />
          </label>
          <button
            disabled={busy}
            className="mt-5 rounded-lg bg-teal-strong px-4 text-label font-bold text-white disabled:opacity-50"
          >
            열기
          </button>
        </form>
        {draft && (
          <div className="space-y-1 text-caption text-text-secondary">
            <p>도서: {draft.bookId}</p>
            <p>
              작성 지점: {draft.position.value}
              {draft.position.unit === 'PAGE' ? '페이지' : '화'} · 인물{' '}
              {draft.characters?.length ?? 0}명 · 단체 {draft.organizations?.length ?? 0}개
            </p>
            <Link
              className="text-teal-strong underline"
              to={ROUTES.WIKI_DRAFT.replace(':draftId', draft.draftId)}
            >
              일반 편집 화면 열기
            </Link>
          </div>
        )}
      </section>
      <section
        className="space-y-3 rounded-xl border border-border p-4"
        aria-labelledby="images-heading"
      >
        <h2 id="images-heading" className="text-title font-bold">
          1-1. 이미지 업로드
        </h2>
        <p className="text-caption text-text-secondary">
          초안을 열고 인물 또는 단체의 이름으로 저장한 이미지 여러 장을 선택해 주세요. 업로드 결과의
          파일명과 imageAssetId를 전달하면 2번 JSON에 연결할 수 있습니다. 이미지는 이 초안에
          저장되며, 인물별 파일명을 다르게 지정해 주세요. 이미 등록한 대상의 기존 프로필 이미지는
          2번에서 자동 교체되지 않습니다.
        </p>
        <label className="block text-label">
          이미지 파일 선택
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={!draft || busy}
            className={`${field} mt-1`}
            onChange={(e) => {
              setImageFiles(
                Array.from(e.target.files, (file) => ({ key: crypto.randomUUID(), file })),
              )
              e.target.value = ''
            }}
          />
        </label>
        {imageFiles.length > 0 && (
          <p className="text-caption text-text-secondary">
            선택됨: {imageFiles.map((item) => item.file.name).join(', ')}
          </p>
        )}
        <button
          type="button"
          disabled={!draft || busy || !imageFiles.length}
          onClick={uploadImages}
          className="rounded-lg bg-teal-strong px-4 py-2 text-label font-bold text-white disabled:opacity-50"
        >
          {busy ? '처리 중...' : `선택한 이미지 ${imageFiles.length}개 업로드`}
        </button>
        {imageResults.length > 0 && (
          <div className="space-y-2">
            <label className="block text-label">
              업로드 결과 · 복사해서 전달해 주세요
              <textarea
                readOnly
                className={`${field} mt-1 min-h-40 font-mono text-caption`}
                value={JSON.stringify(imageResults, null, 2)}
                onFocus={(e) => e.target.select()}
              />
            </label>
            <button
              type="button"
              className="rounded-lg bg-control-neutral px-4 py-2 text-label font-bold"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(JSON.stringify(imageResults, null, 2))
                  setNotice('업로드 결과를 복사했어요.')
                } catch {
                  setError('자동 복사하지 못했어요. 결과 칸을 선택해 직접 복사해 주세요.')
                }
              }}
            >
              결과 복사
            </button>
          </div>
        )}
      </section>
      <section
        className="space-y-3 rounded-xl border border-border p-4"
        aria-labelledby="input-heading"
      >
        <h2 id="input-heading" className="text-title font-bold">
          2. 입력 준비
        </h2>
        <p className="text-caption text-text-secondary">
          예시를 실제 내용으로 바꾸세요. at은 공개 페이지 또는 회차입니다. 같은 이름의 기존 대상이
          있으면 프로필과 행적을 추가합니다.
        </p>
        <label className="block text-label">
          입력 JSON
          <textarea
            className={`${field} mt-1 min-h-80 font-mono text-caption`}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setTasks([])
              setNotice('')
            }}
            spellCheck={false}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!draft || busy}
            onClick={previewPlan}
            className="rounded-lg bg-control-neutral px-4 py-2 text-label font-bold disabled:opacity-50"
          >
            작업 미리보기
          </button>
          <button
            type="button"
            disabled={!tasks.length || busy}
            onClick={save}
            className="rounded-lg bg-teal-strong px-4 py-2 text-label font-bold text-white disabled:opacity-50"
          >
            초안에 저장
          </button>
        </div>
      </section>
      <section
        className="space-y-3 rounded-xl border border-border p-4"
        aria-labelledby="relations-heading"
      >
        <h2 id="relations-heading" className="text-title font-bold">
          3. 관계 일괄 입력
        </h2>
        <p className="text-caption text-text-secondary">
          2번에서 인물과 단체를 먼저 저장한 뒤 이름으로 연결하세요. type은 우호 FRIENDLY, 대립
          HOSTILE, 중립 NEUTRAL, 소속 AFFILIATION입니다. 소속은 인물에서 단체로 입력합니다. at은
          관계가 처음 공개되는 회차 또는 페이지입니다.
        </p>
        <label className="block text-label">
          관계 JSON
          <textarea
            className={`${field} mt-1 min-h-80 font-mono text-caption`}
            value={relationInput}
            onChange={(e) => {
              setRelationInput(e.target.value)
              setRelationTasks([])
              setNotice('')
            }}
            spellCheck={false}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!draft || busy}
            onClick={previewRelations}
            className="rounded-lg bg-control-neutral px-4 py-2 text-label font-bold disabled:opacity-50"
          >
            관계 미리보기
          </button>
          <button
            type="button"
            disabled={!relationTasks.length || busy}
            onClick={saveRelations}
            className="rounded-lg bg-teal-strong px-4 py-2 text-label font-bold text-white disabled:opacity-50"
          >
            관계 저장
          </button>
        </div>
        {relationTasks.length > 0 && (
          <ol className="list-inside list-decimal space-y-1 text-body">
            {relationTasks.map((task) => (
              <li key={task.label}>{task.label}</li>
            ))}
          </ol>
        )}
      </section>
      {error && (
        <p role="alert" className="text-body text-red-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-body text-teal-strong">
          {notice}
        </p>
      )}
      {tasks.length > 0 && (
        <section className="rounded-xl bg-canvas p-4">
          <h2 className="text-title font-bold">저장할 작업</h2>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-body">
            {tasks.map((task, index) => (
              <li key={`${task.key}-${index}`}>{task.label}</li>
            ))}
          </ol>
        </section>
      )}
    </main>
  )
}

export default DevAdminPage
