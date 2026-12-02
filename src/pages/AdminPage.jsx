import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth, useIsLoggedIn } from '@/features/auth'
import { adminApi } from '@/features/admin/api'
import { ROUTES } from '@/constants/routes'
import './admin.css'

const tabs = [
  { id: 'reviews', label: '위키 검수', description: '제출된 위키의 변경 사항을 검토합니다.' },
  {
    id: 'notices',
    label: '공지 관리',
    description: '서비스 공지를 작성하고 게시 상태를 관리합니다.',
  },
  { id: 'terms', label: '약관 관리', description: '약관 버전을 등록하고 시행 일정을 관리합니다.' },
  { id: 'credits', label: 'AI 토큰', description: '회원의 토큰 잔액과 거래를 관리합니다.' },
]
const statusLabels = {
  PENDING: '검수 대기',
  APPROVED: '승인',
  REJECTED: '반려',
  CHANGES_REQUESTED: '수정 요청',
}
const date = (value) =>
  value && !Number.isNaN(Date.parse(value))
    ? new Date(value).toLocaleString('ko-KR', {
        timeZone: 'Asia/Seoul',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—'
const errorText = (error) =>
  error?.response?.status === 403
    ? '관리자 권한 또는 필수 약관 동의를 확인해 주세요.'
    : error?.response?.status === 412
      ? '다른 작업으로 내용이 변경됐어요. 상세를 다시 불러와 확인해 주세요.'
      : error?.response?.data?.error?.message || error?.message || '요청을 처리하지 못했어요.'
const Field = ({ label, children }) => (
  <label className="admin-field">
    <span>{label}</span>
    {children}
  </label>
)
const Code = ({ value }) => <pre className="admin-json">{JSON.stringify(value, null, 2)}</pre>
const Notice = ({ error, message }) =>
  error ? (
    <p className="admin-feedback error" role="alert">
      {errorText(error)}
    </p>
  ) : message ? (
    <p className="admin-feedback" role="status">
      {message}
    </p>
  ) : null
const Empty = ({ children = '표시할 항목이 없습니다.' }) => (
  <div className="admin-empty">{children}</div>
)

/** 요청 결과를 확인할 수 있을 때까지 동일 입력에 같은 중복 방지 키를 사용한다. */
const useAdminWrite = () => {
  const client = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [pendingKey, setPendingKey] = useState(null)
  const run = async ({
    method = 'post',
    path,
    data,
    headers = {},
    csrf = false,
    idempotent = false,
    confirm,
    refresh = ['admin'],
    onSuccess,
  }) => {
    if (busy || (confirm && !window.confirm(confirm))) return
    setBusy(true)
    setError(null)
    setMessage('')
    const signature = JSON.stringify([method, path, data, headers])
    const key = idempotent
      ? pendingKey?.signature === signature
        ? pendingKey.key
        : crypto.randomUUID()
      : null
    if (key) setPendingKey({ signature, key })
    try {
      const token = csrf ? await adminApi.noticeToken() : null
      const result = await adminApi.write(method, path, data, {
        ...headers,
        ...(token ? { 'X-CSRF-TOKEN': token } : {}),
        ...(key ? { 'Idempotency-Key': key } : {}),
      })
      setPendingKey(null)
      setMessage('처리되었습니다.')
      await client.invalidateQueries({ queryKey: refresh })
      if (path.startsWith('/v1/admin/wiki/submissions/')) {
        for (const queryKey of [['wiki'], ['wikiReviews'], ['wikiReview'], ['my', 'reviewSummary']])
          void client.invalidateQueries({ queryKey })
      } else if (path.startsWith('/v1/admin/notices')) {
        void client.invalidateQueries({ queryKey: ['home', 'notices'] })
      }
      onSuccess?.(result)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, message, run }
}

/** 커서 기반 목록을 순서대로 조회한다. */
const useAdminList = (path, params = {}, enabled = true) => {
  const [cursor, setCursor] = useState(undefined)
  const [trail, setTrail] = useState([])
  const query = useQuery({
    queryKey: ['admin', path, params, cursor],
    queryFn: ({ signal }) => adminApi.list(path, { ...params, cursor }, signal),
    enabled,
    retry: false,
  })
  const reset = () => {
    setCursor(undefined)
    setTrail([])
  }
  const next = () => {
    setTrail((values) => [...values, cursor])
    setCursor(query.data.nextCursor)
  }
  const previous = () => {
    setCursor(trail.at(-1))
    setTrail((values) => values.slice(0, -1))
  }
  return { ...query, reset, next, previous, canPrevious: trail.length > 0 }
}
const Pager = ({ list }) => (
  <div className="admin-pager">
    <button type="button" disabled={!list.canPrevious || list.isFetching} onClick={list.previous}>
      ← 이전
    </button>
    <button
      type="button"
      disabled={!list.data?.hasNext || !list.data?.nextCursor || list.isFetching}
      onClick={list.next}
    >
      다음 →
    </button>
  </div>
)
const QueryState = ({ query }) =>
  query.isPending ? (
    <p className="admin-empty" role="status">
      불러오는 중입니다…
    </p>
  ) : query.isError ? (
    <div className="admin-feedback error" role="alert">
      {errorText(query.error)}{' '}
      <button onClick={() => query.refetch()} type="button">
        다시 시도
      </button>
    </div>
  ) : null

/** 제출 목록, 상세, 변경 비교와 검수 결정을 관리한다. */
const Reviews = () => {
  const [status, setStatus] = useState('PENDING')
  const [bookId, setBookId] = useState('')
  const [bookFilter, setBookFilter] = useState('')
  const [id, setId] = useState('')
  const [comment, setComment] = useState('')
  const [reward, setReward] = useState('0')
  const [rewardReason, setRewardReason] = useState('위키 검수 보상')
  const [expected, setExpected] = useState('')
  const list = useAdminList('/v1/admin/wiki/submissions', {
    status: status || undefined,
    bookId: bookFilter || undefined,
  })
  const detail = useQuery({
    queryKey: ['admin', 'review', id],
    queryFn: ({ signal }) =>
      adminApi.read(`/v1/admin/wiki/submissions/${encodeURIComponent(id)}`, signal),
    enabled: !!id,
    retry: false,
  })
  const diff = useQuery({
    queryKey: ['admin', 'review-diff', id],
    queryFn: ({ signal }) =>
      adminApi.read(`/v1/admin/wiki/submissions/${encodeURIComponent(id)}/diff`, signal),
    enabled: !!id,
    retry: false,
  })
  const history = useAdminList(
    `/v1/admin/wiki/submissions/${encodeURIComponent(id)}/history`,
    {},
    !!id,
  )
  const action = useAdminWrite()
  const decide = (kind) => {
    if (!detail.data?.etag) return
    const payload =
      kind === 'approve'
        ? {
            rewardAmount: Number(reward),
            rewardReason: rewardReason.trim(),
            expectedWikiVersion: Number(expected),
            ...(comment.trim() ? { comment: comment.trim() } : {}),
          }
        : kind === 'reject'
          ? { reason: comment.trim() }
          : { comment: comment.trim() }
    action.run({
      path: `/v1/admin/wiki/submissions/${encodeURIComponent(id)}/${kind}`,
      data: payload,
      headers: { 'If-Match': detail.data.etag },
      idempotent: true,
      confirm: `이 제출을 ${kind === 'approve' ? '승인' : kind === 'reject' ? '반려' : '수정 요청'}할까요?`,
      onSuccess: () => setId(''),
    })
  }
  return (
    <>
      <div className="admin-section-head">
        <div>
          <span className="admin-eyebrow">REVIEW QUEUE</span>
          <h2>위키 검수</h2>
          <p>제출 내용과 공개 버전의 차이를 확인한 후 처리합니다.</p>
        </div>
        <Link className="admin-link" to={ROUTES.ADMIN_WIKI}>
          위키 간편등록 ↗
        </Link>
      </div>
      <div className="admin-panel">
        <div className="admin-filters">
          <Field label="검수 상태">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                list.reset()
                setId('')
              }}
            >
              <option value="">전체</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setBookFilter(bookId.trim())
              list.reset()
              setId('')
            }}
          >
            <Field label="도서 ID">
              <input
                placeholder="도서 ID로 필터"
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
              />
            </Field>
            <button className="admin-button secondary">검색</button>
          </form>
        </div>
        <QueryState query={list} />
        {list.data &&
          (list.data.items?.length ? (
            <div className="admin-list">
              {list.data.items.map((item) => (
                <button
                  className={`admin-row ${id === item.submissionId ? 'selected' : ''}`}
                  key={item.submissionId}
                  onClick={() => {
                    setId(item.submissionId)
                    history.reset()
                  }}
                  type="button"
                >
                  <span>
                    <strong>{item.bookTitle || item.title || '위키 제출'}</strong>
                    <small>{item.submissionId}</small>
                  </span>
                  <span className="admin-row-meta">
                    <em>{statusLabels[item.status] ?? item.status}</em>
                    <small>{date(item.submittedAt)}</small>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty>해당 조건의 제출이 없습니다.</Empty>
          ))}
        <Pager list={list} />
      </div>
      {id && (
        <div className="admin-panel admin-detail">
          <div className="admin-panel-title">
            <h3>제출 상세</h3>
            <button type="button" onClick={() => setId('')}>
              닫기 ×
            </button>
          </div>
          <QueryState query={detail} />
          {detail.data && (
            <>
              <p className="admin-mono">{id}</p>
              <div className="admin-meta">
                상태 <b>{statusLabels[detail.data.data.status] ?? detail.data.data.status}</b> ·
                제출 {date(detail.data.data.submittedAt)}
              </div>
              <details open>
                <summary>변경 비교</summary>
                <QueryState query={diff} />
                {diff.data && <Code value={diff.data.data} />}
              </details>
              <details>
                <summary>제출 내용</summary>
                <Code value={detail.data.data.snapshot ?? detail.data.data} />
              </details>
              <details>
                <summary>검수 이력</summary>
                <QueryState query={history} />
                {history.data && <Code value={history.data.items} />}
                <Pager list={history} />
              </details>
              {detail.data.data.status === 'PENDING' && (
                <div className="admin-action-form">
                  <Field label="검수 의견 · 반려 사유">
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="검수 의견 또는 반려·수정 요청 사유"
                    />
                  </Field>
                  <div className="admin-grid">
                    <Field label="보상 토큰">
                      <input
                        type="number"
                        min="0"
                        value={reward}
                        onChange={(e) => setReward(e.target.value)}
                      />
                    </Field>
                    <Field label="예상 공개 버전">
                      <input
                        type="number"
                        min="0"
                        value={expected}
                        onChange={(e) => setExpected(e.target.value)}
                        placeholder={String(diff.data?.data?.currentVersion ?? '0')}
                      />
                    </Field>
                  </div>
                  <Field label="보상 사유">
                    <input value={rewardReason} onChange={(e) => setRewardReason(e.target.value)} />
                  </Field>
                  {!detail.data.etag && (
                    <p className="admin-feedback error">
                      검수 버전(ETag)을 받지 못해 처리할 수 없습니다.
                    </p>
                  )}
                  <div className="admin-actions">
                    <button
                      className="admin-button"
                      disabled={
                        action.busy ||
                        !detail.data.etag ||
                        expected === '' ||
                        !rewardReason.trim() ||
                        !Number.isInteger(Number(reward)) ||
                        Number(reward) < 0 ||
                        !Number.isInteger(Number(expected)) ||
                        Number(expected) < 0
                      }
                      onClick={() => decide('approve')}
                      type="button"
                    >
                      승인
                    </button>
                    <button
                      className="admin-button secondary"
                      disabled={action.busy || !detail.data.etag || !comment.trim()}
                      onClick={() => decide('request-changes')}
                      type="button"
                    >
                      수정 요청
                    </button>
                    <button
                      className="admin-button danger"
                      disabled={action.busy || !detail.data.etag || !comment.trim()}
                      onClick={() => decide('reject')}
                      type="button"
                    >
                      반려
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          <Notice error={action.error} message={action.message} />
        </div>
      )}
    </>
  )
}

const emptyNotice = { title: '', summary: '', content: '', pinned: false, published: false }
/** 공지의 목록과 본문, 게시 상태를 관리한다. */
const Notices = () => {
  const [id, setId] = useState('')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(emptyNotice)
  const [sort, setSort] = useState('latest')
  const [file, setFile] = useState(null)
  const list = useAdminList('/v1/admin/notices', { sort })
  const detail = useQuery({
    queryKey: ['admin', 'notice', id],
    queryFn: ({ signal }) => adminApi.read(`/v1/admin/notices/${encodeURIComponent(id)}`, signal),
    enabled: !!id,
    retry: false,
  })
  const action = useAdminWrite()
  const change = (field, value) => setForm((old) => ({ ...old, [field]: value }))
  const edit = () => {
    const item = detail.data.data
    setForm({
      title: item.title ?? '',
      summary: item.summary ?? '',
      content: item.content ?? '',
      pinned: !!item.pinned,
      published: !!item.published,
    })
    setEditing(true)
  }
  const save = (e) => {
    e.preventDefault()
    action.run({
      method: id ? 'patch' : 'post',
      path: `/v1/admin/notices${id ? `/${encodeURIComponent(id)}` : ''}`,
      data: form,
      csrf: true,
      confirm: form.published ? '이 공지를 게시하거나 게시 상태로 저장할까요?' : null,
      onSuccess: () => {
        setEditing(false)
        setId('')
      },
    })
  }
  const upload = () => {
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    action.run({
      path: '/v1/admin/notices/images',
      data: body,
      csrf: true,
      headers: { 'Content-Type': 'multipart/form-data' },
      onSuccess: (result) => {
        setFile(null)
        window.alert(`이미지 업로드 완료: ${result?.imageId ?? '서버 응답 확인'}`)
      },
    })
  }
  return (
    <>
      <div className="admin-section-head">
        <div>
          <span className="admin-eyebrow">COMMUNICATION</span>
          <h2>공지 관리</h2>
          <p>안내를 작성하고 게시 여부를 관리합니다.</p>
        </div>
        <button
          className="admin-button"
          type="button"
          onClick={() => {
            setId('')
            setForm(emptyNotice)
            setEditing(true)
          }}
        >
          + 새 공지
        </button>
      </div>
      <div className="admin-panel">
        <div className="admin-panel-title">
          <h3>공지 목록</h3>
          <select
            aria-label="공지 정렬"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              list.reset()
            }}
          >
            <option value="latest">최신순</option>
            <option value="oldest">오래된순</option>
          </select>
        </div>
        <QueryState query={list} />
        {list.data &&
          (list.data.items?.length ? (
            <div className="admin-list">
              {list.data.items.map((item) => (
                <button
                  key={item.noticeId}
                  className={`admin-row ${item.noticeId === id ? 'selected' : ''}`}
                  type="button"
                  onClick={() => {
                    setId(item.noticeId)
                    setEditing(false)
                  }}
                >
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.summary || '요약 없음'}</small>
                  </span>
                  <span className="admin-row-meta">
                    <em>{item.published ? '게시' : '미게시'}</em>
                    {item.pinned && <small>고정</small>}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty>등록된 공지가 없습니다.</Empty>
          ))}
        <Pager list={list} />
      </div>
      {id && !editing && (
        <div className="admin-panel admin-detail">
          <div className="admin-panel-title">
            <h3>공지 상세</h3>
            <button type="button" onClick={() => setId('')}>
              닫기 ×
            </button>
          </div>
          <QueryState query={detail} />
          {detail.data && (
            <>
              <h4>{detail.data.data.title}</h4>
              <p>{detail.data.data.summary}</p>
              <pre className="admin-copy">{detail.data.data.content}</pre>
              <div className="admin-actions">
                <button type="button" className="admin-button secondary" onClick={edit}>
                  수정
                </button>
                <button
                  type="button"
                  className="admin-button danger"
                  disabled={action.busy}
                  onClick={() =>
                    action.run({
                      method: 'delete',
                      path: `/v1/admin/notices/${encodeURIComponent(id)}`,
                      csrf: true,
                      confirm: '이 공지를 삭제할까요? 삭제 후 복구할 수 없습니다.',
                      onSuccess: () => setId(''),
                    })
                  }
                >
                  삭제
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {editing && (
        <form className="admin-panel admin-action-form" onSubmit={save}>
          <div className="admin-panel-title">
            <h3>{id ? '공지 수정' : '새 공지'}</h3>
            <button type="button" onClick={() => setEditing(false)}>
              닫기 ×
            </button>
          </div>
          <Field label="제목">
            <input
              required
              maxLength="200"
              value={form.title}
              onChange={(e) => change('title', e.target.value)}
            />
          </Field>
          <Field label="요약">
            <input
              maxLength="500"
              value={form.summary}
              onChange={(e) => change('summary', e.target.value)}
            />
          </Field>
          <Field label="본문 (Markdown)">
            <textarea
              required
              maxLength="50000"
              rows="8"
              value={form.content}
              onChange={(e) => change('content', e.target.value)}
            />
          </Field>
          <div className="admin-checks">
            <label>
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => change('pinned', e.target.checked)}
              />{' '}
              상단 고정
            </label>
            <label>
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => change('published', e.target.checked)}
              />{' '}
              게시
            </label>
          </div>
          <button
            className="admin-button"
            disabled={action.busy || !form.title.trim() || !form.content.trim()}
          >
            저장
          </button>
        </form>
      )}
      <div className="admin-panel">
        <h3>공지 이미지 업로드</h3>
        <p className="admin-note">
          JPEG 또는 PNG, 최대 5MB. 업로드된 이미지의 본문 연결은 서버에서 아직 지원하지 않습니다.
        </p>
        <div className="admin-actions">
          <input
            aria-label="공지 이미지"
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <button
            className="admin-button secondary"
            type="button"
            disabled={!file || action.busy}
            onClick={upload}
          >
            업로드
          </button>
        </div>
      </div>
      <Notice error={action.error} message={action.message} />
    </>
  )
}

/** 약관 버전의 등록과 시행 일정을 관리한다. */
const Terms = () => {
  const [id, setId] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    termId: '',
    type: 'SERVICE',
    version: '',
    title: '',
    content: '',
    required: true,
  })
  const [effectiveAt, setEffectiveAt] = useState('')
  const [reconsent, setReconsent] = useState(false)
  const list = useAdminList('/v1/admin/terms/versions')
  const detail = useQuery({
    queryKey: ['admin', 'term', id],
    queryFn: ({ signal }) =>
      adminApi.read(`/v1/admin/terms/versions/${encodeURIComponent(id)}`, signal),
    enabled: !!id,
    retry: false,
  })
  const action = useAdminWrite()
  const change = (field, value) => setForm((old) => ({ ...old, [field]: value }))
  return (
    <>
      <div className="admin-section-head">
        <div>
          <span className="admin-eyebrow">POLICY</span>
          <h2>약관 관리</h2>
          <p>버전과 시행 일정을 확인합니다.</p>
        </div>
        <button
          className="admin-button"
          type="button"
          onClick={() => {
            setCreating(true)
            setId('')
          }}
        >
          + 버전 등록
        </button>
      </div>
      <div className="admin-panel">
        <h3>약관 버전</h3>
        <QueryState query={list} />
        {list.data &&
          (list.data.items?.length ? (
            <div className="admin-list">
              {list.data.items.map((item) => (
                <button
                  className="admin-row"
                  key={item.termVersionId}
                  type="button"
                  onClick={() => {
                    setId(item.termVersionId)
                    setCreating(false)
                  }}
                >
                  <span>
                    <strong>{item.title}</strong>
                    <small>
                      {item.type} · {item.version} · {item.required ? '필수' : '선택'}
                    </small>
                  </span>
                  <span className="admin-row-meta">
                    <em>{item.publicationStatus || '초안'}</em>
                    <small>{date(item.effectiveAt)}</small>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty>등록된 약관 버전이 없습니다.</Empty>
          ))}
        <Pager list={list} />
      </div>
      {id && (
        <div className="admin-panel admin-detail">
          <div className="admin-panel-title">
            <h3>약관 상세</h3>
            <button type="button" onClick={() => setId('')}>
              닫기 ×
            </button>
          </div>
          <QueryState query={detail} />
          {detail.data && (
            <>
              <h4>
                {detail.data.data.title} · {detail.data.data.version}
              </h4>
              <p className="admin-mono">{id}</p>
              <pre className="admin-copy">{detail.data.data.content}</pre>
              <form
                className="admin-action-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  action.run({
                    method: 'put',
                    path: `/v1/admin/terms/versions/${encodeURIComponent(id)}/publication`,
                    data: {
                      effectiveAt: new Date(effectiveAt).toISOString(),
                      requiresReconsent: reconsent,
                    },
                    confirm: '이 약관의 시행 일정을 설정할까요?',
                  })
                }}
              >
                <Field label="시행 일시">
                  <input
                    required
                    type="datetime-local"
                    value={effectiveAt}
                    onChange={(e) => setEffectiveAt(e.target.value)}
                  />
                </Field>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={reconsent}
                    onChange={(e) => setReconsent(e.target.checked)}
                  />{' '}
                  재동의 필요
                </label>
                <button className="admin-button" disabled={action.busy || !effectiveAt}>
                  시행 설정
                </button>
              </form>
            </>
          )}
        </div>
      )}
      {creating && (
        <form
          className="admin-panel admin-action-form"
          onSubmit={(e) => {
            e.preventDefault()
            action.run({
              path: '/v1/admin/terms/versions',
              data: form,
              onSuccess: () => setCreating(false),
            })
          }}
        >
          <div className="admin-panel-title">
            <h3>새 약관 버전</h3>
            <button type="button" onClick={() => setCreating(false)}>
              닫기 ×
            </button>
          </div>
          <Field label="약관 ID (UUID)">
            <input
              required
              value={form.termId}
              onChange={(e) => change('termId', e.target.value)}
            />
          </Field>
          <div className="admin-grid">
            <Field label="종류">
              <select value={form.type} onChange={(e) => change('type', e.target.value)}>
                <option value="SERVICE">서비스</option>
                <option value="PRIVACY">개인정보</option>
                <option value="OPTIONAL">선택</option>
              </select>
            </Field>
            <Field label="버전">
              <input
                required
                value={form.version}
                onChange={(e) => change('version', e.target.value)}
              />
            </Field>
          </div>
          <Field label="제목">
            <input required value={form.title} onChange={(e) => change('title', e.target.value)} />
          </Field>
          <Field label="본문">
            <textarea
              required
              rows="8"
              value={form.content}
              onChange={(e) => change('content', e.target.value)}
            />
          </Field>
          <label className="admin-check">
            <input
              type="checkbox"
              checked={form.required}
              onChange={(e) => change('required', e.target.checked)}
            />{' '}
            필수 약관
          </label>
          <button
            className="admin-button"
            disabled={action.busy || !form.title.trim() || !form.content.trim()}
          >
            초안 등록
          </button>
        </form>
      )}
      <Notice error={action.error} message={action.message} />
    </>
  )
}

/** 회원별 잔액과 거래를 조회하고 지급·회수·환불을 처리한다. */
const Credits = () => {
  const [member, setMember] = useState('')
  const [memberId, setMemberId] = useState('')
  const [type, setType] = useState('GRANT')
  const [amount, setAmount] = useState('1')
  const [reason, setReason] = useState('')
  const [transaction, setTransaction] = useState('')
  const [refundReason, setRefundReason] = useState('')
  const [transactionFilter, setTransactionFilter] = useState({ type: '', from: '', to: '' })
  const balance = useQuery({
    queryKey: ['admin', 'credits', memberId],
    queryFn: ({ signal }) =>
      adminApi.read(`/v1/admin/members/${encodeURIComponent(memberId)}/ai/credits`, signal),
    enabled: !!memberId,
    retry: false,
  })
  const list = useAdminList(
    `/v1/admin/members/${encodeURIComponent(memberId)}/ai/credit-transactions`,
    {
      type: transactionFilter.type || undefined,
      from: transactionFilter.from ? new Date(transactionFilter.from).toISOString() : undefined,
      to: transactionFilter.to ? new Date(transactionFilter.to).toISOString() : undefined,
    },
    !!memberId,
  )
  const action = useAdminWrite()
  return (
    <>
      <div className="admin-section-head">
        <div>
          <span className="admin-eyebrow">CREDITS</span>
          <h2>AI 토큰</h2>
          <p>회원 ID로 잔액과 거래 내역을 확인합니다.</p>
        </div>
      </div>
      <form
        className="admin-panel admin-search"
        onSubmit={(e) => {
          e.preventDefault()
          setMemberId(member.trim())
          list.reset()
        }}
      >
        <Field label="회원 ID (UUID)">
          <input
            required
            value={member}
            onChange={(e) => setMember(e.target.value)}
            placeholder="회원을 식별할 ID를 입력하세요"
          />
        </Field>
        <button className="admin-button">조회</button>
      </form>
      {memberId && (
        <>
          <div className="admin-panel">
            <h3>토큰 잔액</h3>
            <QueryState query={balance} />
            {balance.data && (
              <div className="admin-stats">
                {[
                  ['사용 가능', balance.data.data.available],
                  ['전체 잔액', balance.data.data.balance],
                  ['예약', balance.data.data.reserved],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{value ?? '—'}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="admin-panel">
            <h3>거래 내역</h3>
            <div className="admin-grid admin-transaction-filters">
              <Field label="거래 유형">
                <select
                  value={transactionFilter.type}
                  onChange={(e) => {
                    setTransactionFilter((value) => ({ ...value, type: e.target.value }))
                    list.reset()
                  }}
                >
                  <option value="">전체</option>
                  <option value="GRANT">지급</option>
                  <option value="USE">사용</option>
                  <option value="RECOVERY">회수</option>
                  <option value="REFUND">환불</option>
                </select>
              </Field>
              <Field label="시작 일시">
                <input
                  type="datetime-local"
                  value={transactionFilter.from}
                  onChange={(e) => {
                    setTransactionFilter((value) => ({ ...value, from: e.target.value }))
                    list.reset()
                  }}
                />
              </Field>
              <Field label="종료 일시">
                <input
                  type="datetime-local"
                  value={transactionFilter.to}
                  onChange={(e) => {
                    setTransactionFilter((value) => ({ ...value, to: e.target.value }))
                    list.reset()
                  }}
                />
              </Field>
            </div>
            <QueryState query={list} />
            {list.data &&
              (list.data.items?.length ? (
                <div className="admin-list">
                  {list.data.items.map((item) => (
                    <div className="admin-row" key={item.transactionId}>
                      <span>
                        <strong>{item.reason || item.type}</strong>
                        <small>
                          {item.transactionId} · {date(item.createdAt)}
                        </small>
                      </span>
                      <span className="admin-row-meta">
                        <em>
                          {item.amount > 0 ? '+' : ''}
                          {item.amount}
                        </em>
                        {item.type === 'USE' && (
                          <button
                            type="button"
                            className="admin-link"
                            onClick={() => setTransaction(item.transactionId)}
                          >
                            환불 선택
                          </button>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty>거래 내역이 없습니다.</Empty>
              ))}
            <Pager list={list} />
          </div>
          <form
            className="admin-panel admin-action-form"
            onSubmit={(e) => {
              e.preventDefault()
              action.run({
                path: `/v1/admin/members/${encodeURIComponent(memberId)}/ai/credit-adjustments`,
                data: { type, amount: Number(amount), reason: reason.trim() },
                idempotent: true,
                confirm: `${memberId} 회원의 토큰 ${amount}개를 ${type === 'GRANT' ? '지급' : '회수'}할까요?`,
                onSuccess: () => setReason(''),
              })
            }}
          >
            <h3>토큰 지급 · 회수</h3>
            <div className="admin-grid">
              <Field label="유형">
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="GRANT">지급</option>
                  <option value="RECOVERY">회수</option>
                </select>
              </Field>
              <Field label="수량">
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </Field>
            </div>
            <Field label="처리 사유">
              <input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <button
              className="admin-button"
              disabled={
                action.busy ||
                !reason.trim() ||
                !Number.isInteger(Number(amount)) ||
                Number(amount) < 1
              }
            >
              토큰 {type === 'GRANT' ? '지급' : '회수'}
            </button>
          </form>
          <form
            className="admin-panel admin-action-form"
            onSubmit={(e) => {
              e.preventDefault()
              action.run({
                path: `/v1/admin/ai/credit-transactions/${encodeURIComponent(transaction.trim())}/refund`,
                data: { reason: refundReason.trim() },
                idempotent: true,
                confirm: '선택한 사용 거래를 전액 환불할까요?',
                onSuccess: () => {
                  setTransaction('')
                  setRefundReason('')
                },
              })
            }}
          >
            <h3>사용 거래 환불</h3>
            <Field label="거래 ID">
              <input
                required
                value={transaction}
                onChange={(e) => setTransaction(e.target.value)}
              />
            </Field>
            <Field label="환불 사유">
              <input
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
              />
            </Field>
            <button
              className="admin-button secondary"
              disabled={action.busy || !transaction.trim() || !refundReason.trim()}
            >
              환불
            </button>
          </form>
        </>
      )}
      <Notice error={action.error} message={action.message} />
    </>
  )
}

/** NOSPO 운영 기능을 관리자 권한으로 제공한다. */
const AdminPage = () => {
  const loggedIn = useIsLoggedIn({ persistPreview: false })
  const authStatus = useAuth((state) => state.status)
  const restoreSession = useAuth((state) => state.restoreSession)
  const member = useAuth((state) => state.member)
  const [tab, setTab] = useState('reviews')
  if (!loggedIn)
    return (
      <main className="admin-auth">
        <div className="admin-brand">
          NOSPO <span>ADMIN</span>
        </div>
        {['unknown', 'checking'].includes(authStatus) ? (
          <p>로그인 상태를 확인하고 있어요.</p>
        ) : authStatus === 'error' ? (
          <>
            <p>로그인 상태를 확인하지 못했어요.</p>
            <button className="admin-button" type="button" onClick={restoreSession}>
              다시 시도
            </button>
          </>
        ) : (
          <>
            <h1>관리자 로그인</h1>
            <p>관리자 계정으로 로그인해 주세요.</p>
            <Link className="admin-button" to={ROUTES.AUTH_LOGIN}>
              로그인
            </Link>
          </>
        )}
      </main>
    )
  const current = tabs.find((item) => item.id === tab)
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to={ROUTES.ADMIN}>
          NOSPO <span>ADMIN</span>
        </Link>
        <p className="admin-side-caption">운영 관리</p>
        <nav aria-label="관리자 메뉴">
          {tabs.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? 'active' : ''}
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => setTab(item.id)}
            >
              <span className="admin-nav-index">0{index + 1}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to={ROUTES.ADMIN_WIKI}>위키 간편등록 ↗</Link>
          <Link to={ROUTES.HOME}>서비스로 돌아가기 ↗</Link>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span>관리자 센터</span>
            <span className="admin-breadcrumb"> / {current.label}</span>
          </div>
          <span className="admin-user">{member?.nickname || '관리자'}</span>
        </header>
        <div className="admin-content">
          {tab === 'reviews' && <Reviews />}
          {tab === 'notices' && <Notices />}
          {tab === 'terms' && <Terms />}
          {tab === 'credits' && <Credits />}
        </div>
      </main>
    </div>
  )
}
export default AdminPage
