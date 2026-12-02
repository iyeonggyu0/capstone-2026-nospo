import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Background,
  BaseEdge,
  EdgeLabelRenderer,
  Handle,
  Position,
  ReactFlow,
  useInternalNode,
} from '@xyflow/react'
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'
import '@xyflow/react/dist/style.css'
import relationshipImage from '@/assets/images/relationship-img.png'
import { invalidateCreditQueries } from '@/lib/query-client'
import { createRelationship, getRelationshipHistory, getRelationshipJob } from '../api/relationship'
import { getWikiEntities } from '../api'
import { WikiImage } from './WikiImage'
import {
  availableRelationshipHistory,
  graphResultToModel,
  prominentPeople,
} from './relationshipHistory'
import './relationship.css'

const relationKind = (type = '') => {
  if (['HOSTILE', 'ENEMY', '대립', '적대'].includes(type)) return 'conflict'
  if (['FRIENDLY', 'FRIEND', 'ALLY', '우호', '친밀', '가족', '연인', '동료'].includes(type))
    return 'close'
  return 'other'
}

const labels = {
  FRIENDLY: '우호',
  FRIEND: '친구',
  ALLY: '동료',
  HOSTILE: '대립',
  ENEMY: '적대',
  NEUTRAL: '중립',
}

const PersonNode = ({ data }) => {
  return (
    <div
      className={`relationship-person ${data.dimmed ? 'is-dimmed' : ''} ${data.focused ? 'is-focused' : ''}`}
    >
      <Handle type="target" position={Position.Left} />
      <div className={`relationship-avatar-slot ${data.prominent ? 'is-prominent' : ''}`}>
        <div className="relationship-avatar">
          <WikiImage src={data.imageUrl} fallback={<span>{data.name?.slice(0, 1)}</span>} />
        </div>
      </div>
      <strong>{data.name}</strong>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
const nodeTypes = { person: PersonNode }

/** 노드 방향을 따라 원의 가장자리를 직선으로 연결한다. */
const RelationshipEdge = ({ id, source, target, data }) => {
  const from = useInternalNode(source)
  const to = useInternalNode(target)
  if (!from || !to) return null
  const x1 = from.internals.positionAbsolute.x + 47
  const y1 = from.internals.positionAbsolute.y + 35
  const x2 = to.internals.positionAbsolute.x + 47
  const y2 = to.internals.positionAbsolute.y + 35
  const length = Math.hypot(x2 - x1, y2 - y1) || 1
  const dx = (x2 - x1) / length
  const dy = (y2 - y1) / length
  const startRadius = from.data.prominent ? 36 : 29
  const endRadius = to.data.prominent ? 36 : 29
  return (
    <>
      <BaseEdge
        id={id}
        path={`M ${x1 + dx * startRadius} ${y1 + dy * startRadius} L ${x2 - dx * endRadius} ${y2 - dy * endRadius}`}
        className={`relationship-line relationship-line--${data.kind} ${data.dimmed ? 'is-dimmed' : ''}`}
      />
      {data.showLabel && (
        <EdgeLabelRenderer>
          <span
            className={`relationship-edge-label relationship-edge-label--${data.kind}`}
            style={{
              transform: `translate(-50%, -50%) translate(${(x1 + x2) / 2}px, ${(y1 + y2) / 2}px)`,
            }}
          >
            {data.label}
          </span>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
const edgeTypes = { relationship: RelationshipEdge }

const previewHistory = [
  {
    graphId: 'preview-1',
    generatedPosition: { unit: 'EPISODE', value: 20 },
    createdAt: '2026-01-02T00:00:00Z',
    nodes: [
      { id: '1', name: '서하준' },
      { id: '2', name: '배서현' },
      { id: '3', name: '김민솔' },
    ],
    edges: [
      { id: 'r1', from: '1', to: '2', type: 'FRIENDLY' },
      { id: 'r2', from: '2', to: '3', type: 'HOSTILE' },
    ],
  },
  {
    graphId: 'preview-2',
    generatedPosition: { unit: 'EPISODE', value: 10 },
    createdAt: '2026-01-01T00:00:00Z',
    nodes: [
      { id: '1', name: '서하준' },
      { id: '2', name: '배서현' },
    ],
    edges: [{ id: 'r1', from: '1', to: '2', type: 'FRIENDLY' }],
  },
]

/** 저장된 관계도만 조회하고, 사용자가 요청한 경우에만 새로 생성한다. */
export const RelationshipMap = ({ bookId, position, preview = false, wikiVersion }) => {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [chosen, setChosen] = useState(null)
  const [dismissed, setDismissed] = useState(null)
  const [jobId, setJobId] = useState(null)
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const request = useRef(null)
  const lastPosition = useRef(position)
  const [direction, setDirection] = useState(null)
  const positionKey = `${position?.unit}:${position?.value}`
  useEffect(() => {
    const previous = lastPosition.current
    if (
      previous &&
      position &&
      (previous.unit !== position.unit || previous.value !== position.value)
    ) {
      setDirection(
        previous.unit === position.unit && position.value < previous.value ? 'back' : 'forward',
      )
      setChosen(null)
      setSelected(null)
    }
    lastPosition.current = position
  }, [position])
  const historyQuery = useQuery({
    queryKey: ['wiki', 'relationship-history', bookId, position?.unit, position?.value],
    queryFn: ({ signal }) => (preview ? previewHistory : getRelationshipHistory(bookId, signal)),
    enabled: !!position,
    retry: false,
  })
  const history = useMemo(
    () => availableRelationshipHistory(historyQuery.data ?? [], position),
    [historyQuery.data, position],
  )
  const active = history.find((item) => item.graphId === chosen) ?? history[0]
  const imageList = useQuery({
    queryKey: [
      'wiki',
      'relationship-images',
      bookId,
      active?.generatedPosition?.unit,
      active?.generatedPosition?.value,
      wikiVersion,
    ],
    queryFn: async ({ signal }) => {
      let cursor
      const items = []
      do {
        const page = await getWikiEntities({
          bookId,
          kind: 'characters',
          positionValue: active.generatedPosition.value,
          cursor,
          signal,
        })
        items.push(...(page.items ?? []))
        cursor = page.hasNext ? page.nextCursor : null
        if (page.hasNext && !cursor) throw new Error('INVALID_CHARACTER_CURSOR')
      } while (cursor)
      return items
    },
    enabled:
      !preview &&
      !!active &&
      active.nodes?.some((node) => node.type === 'CHARACTER' && !node.imageUrl),
    retry: false,
  })
  const graph = {
    data: active
      ? graphResultToModel({
          ...active,
          nodes: (active.nodes ?? []).map((node) => ({
            ...node,
            imageUrl:
              node.imageUrl ||
              (node.type === 'CHARACTER'
                ? imageList.data?.find((item) => item.entityId === node.id)?.imageUrl
                : null),
          })),
        })
      : null,
  }
  const job = useQuery({
    queryKey: ['wiki', 'relationship-job', jobId],
    queryFn: async ({ signal }) => {
      const result = await getRelationshipJob(jobId, signal)
      if (['SUCCEEDED', 'COMPLETED', 'FAILED', 'CANCELLED'].includes(result.status))
        invalidateCreditQueries()
      return result
    },
    enabled: !!jobId && !preview,
    retry: false,
    refetchInterval: (query) =>
      ['SUCCEEDED', 'COMPLETED', 'FAILED', 'CANCELLED'].includes(query.state.data?.status)
        ? false
        : 2000,
  })
  useEffect(() => {
    if (!jobId || !['SUCCEEDED', 'COMPLETED'].includes(job.data?.status)) return
    let cancelled = false
    queryClient
      .invalidateQueries({ queryKey: ['wiki', 'relationship-history', bookId] })
      .then(() => {
        if (cancelled) return
        setJobId(null)
        setChosen(null)
        setDismissed(positionKey)
        request.current = null
      })
    return () => {
      cancelled = true
    }
  }, [jobId, job.data?.status, queryClient, bookId, positionKey])
  const generate = async () => {
    if (submitting || jobId || !position) return
    setSubmitError('')
    if (preview) {
      setDismissed(positionKey)
      return
    }
    const body = { bookId, position, ...(active ? { regenerateFromGraphId: active.graphId } : {}) }
    const signature = JSON.stringify(body)
    if (request.current?.signature !== signature)
      request.current = { signature, key: crypto.randomUUID() }
    setSubmitting(true)
    try {
      const accepted = await createRelationship(body, request.current.key)
      invalidateCreditQueries()
      if (!accepted.jobId) throw new Error('INVALID_JOB')
      setJobId(accepted.jobId)
    } catch (error) {
      setSubmitError(
        error.response?.data?.error?.code === 'INSUFFICIENT_CREDITS'
          ? 'AI 토큰이 부족해요.'
          : '생성 요청을 확인하지 못했어요. 다시 시도하면 같은 요청으로 확인합니다.',
      )
    } finally {
      setSubmitting(false)
    }
  }
  const changed =
    direction ||
    (history[0] && history[0].generatedPosition.value !== position?.value ? 'forward' : null)
  const showNotice = !!changed && dismissed !== positionKey
  const { nodes, edges } = useMemo(() => {
    if (!graph.data) return { nodes: [], edges: [] }
    const prominent = prominentPeople(graph.data)
    const points = graph.data.people.map((person) => ({ id: String(person.entityId), person }))
    const links = graph.data.relations.map((relation) => ({ ...relation }))
    const simulation = forceSimulation(points)
      .force(
        'link',
        forceLink(links)
          .id((node) => node.id)
          .distance(180),
      )
      .force('charge', forceManyBody().strength(-850))
      .force('collide', forceCollide(90))
      .force('x', forceX(0).strength(0.08))
      .force('y', forceY(0).strength(0.08))
      .stop()
    simulation.tick(220)
    const visibleRelations = graph.data.relations.filter(
      (relation) => filter === 'all' || relationKind(relation.type) === filter,
    )
    const neighbors = new Set(
      visibleRelations
        .filter((relation) => relation.source === selected || relation.target === selected)
        .flatMap((relation) => [relation.source, relation.target]),
    )
    return {
      nodes: points.map(({ id, person, x, y }) => ({
        id,
        type: 'person',
        position: { x, y },
        data: {
          ...person,
          prominent: prominent.has(id),
          focused: id === selected,
          dimmed: !!selected && id !== selected && !neighbors.has(id),
        },
      })),
      edges: visibleRelations.map((relation) => ({
        id: relation.id,
        source: relation.source,
        target: relation.target,
        type: 'relationship',
        data: {
          kind: relationKind(relation.type),
          label: labels[relation.type] ?? relation.type ?? '관계',
          dimmed: !!selected && relation.source !== selected && relation.target !== selected,
          showLabel: selected
            ? relation.source === selected || relation.target === selected
            : visibleRelations.length <= 5,
        },
      })),
    }
  }, [graph.data, filter, selected])

  if (
    !position ||
    historyQuery.isPending ||
    submitting ||
    (jobId && !job.isError && !['FAILED', 'CANCELLED'].includes(job.data?.status))
  )
    return (
      <section className="relationship-loading" role="status">
        <h2>{jobId || submitting ? '관계도 만드는 중' : '관계도 불러오는 중'}</h2>
        <p>현재 진도에 맞는 관계도를 확인하고 있어요.</p>
        <div className="relationship-loading-art">
          <img src={relationshipImage} alt="" />
          <i />
          <i />
          <i />
        </div>
        <span>잠시만 기다려 주세요.</span>
      </section>
    )
  if (historyQuery.isError)
    return (
      <section className="relationship-message" role="alert">
        <h2>관계도 기록을 불러오지 못했어요</h2>
        <p>잠시 후 다시 시도해 주세요.</p>
        <button type="button" onClick={() => historyQuery.refetch()}>
          다시 시도
        </button>
      </section>
    )
  if (!active && !showNotice && !jobId)
    return (
      <section className="relationship-intro">
        <h2>인물 관계도</h2>
        <div className="relationship-intro-content">
          <span className="relationship-badge">읽은 지점까지만 안전하게</span>
          <img src={relationshipImage} alt="" />
          <h3>아직 볼 수 있는 관계도가 없어요</h3>
          <p>현재 진도에 맞춰 관계도를 만들어 보세요.</p>
          <button type="button" onClick={generate}>
            AI 토큰 1개로 관계도 만들기
          </button>
          {submitError && <p role="alert">{submitError}</p>}
        </div>
      </section>
    )
  return (
    <section className="relationship-map">
      <div className="relationship-heading">
        <h2>인물 관계도</h2>
        <div className="relationship-toolbar">
          <select
            aria-label="관계 유형"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">전체</option>
            <option value="close">친밀</option>
            <option value="conflict">대립</option>
          </select>
          <select
            aria-label="관계도 기록"
            value={active?.graphId ?? ''}
            onChange={(event) => {
              setChosen(event.target.value)
              setSelected(null)
            }}
          >
            {history.map((item) => (
              <option key={item.graphId} value={item.graphId}>
                {item.generatedPosition.value}
                {item.generatedPosition.unit === 'PAGE' ? '페이지' : '화'} ·{' '}
                {new Date(item.createdAt).toLocaleDateString('ko-KR')}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="relationship-canvas">
        {active && (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodeClick={(_, node) =>
              setSelected((current) => (current === node.id ? null : node.id))
            }
            onPaneClick={() => setSelected(null)}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            minZoom={0.3}
            maxZoom={2}
            nodesConnectable={false}
            nodesDraggable={false}
            elementsSelectable
            style={{ background: 'transparent' }}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={20} size={1} color="#e2e8e5" />
          </ReactFlow>
        )}
        {active && (
          <span className="relationship-hint">인물을 누르면 관계를 자세히 볼 수 있어요</span>
        )}
        {(showNotice || jobId) && (
          <div className="relationship-notice" role="dialog" aria-label="진도 변경 안내">
            <button
              className="relationship-notice-close"
              type="button"
              aria-label="안내 닫기"
              onClick={() => {
                setDismissed(positionKey)
                setChosen(null)
                if (['FAILED', 'CANCELLED'].includes(job.data?.status)) {
                  setJobId(null)
                  request.current = null
                }
              }}
              disabled={!!jobId && !['FAILED', 'CANCELLED'].includes(job.data?.status)}
            >
              ×
            </button>
            <h3>
              {direction === 'back' ? (
                <>
                  기존 진도보다
                  <br />
                  이전으로 돌아갔어요.
                </>
              ) : (
                <>새로운 진도로 이동했어요.</>
              )}
            </h3>
            <p>현재 진도에 맞춰 관계도를 새로 만들 수 있어요.</p>
            <button
              className="relationship-notice-action"
              type="button"
              onClick={generate}
              disabled={submitting || !!jobId}
            >
              AI 토큰 1개로 관계도 만들기
            </button>
            {job.isError && (
              <p role="alert">
                생성 상태를 확인하지 못했어요.{' '}
                <button type="button" onClick={() => job.refetch()}>
                  상태 다시 확인
                </button>
              </p>
            )}
            {['FAILED', 'CANCELLED'].includes(job.data?.status) && (
              <p role="alert">관계도 생성에 실패했어요. 작업 상태와 토큰 내역을 확인해 주세요.</p>
            )}
            {submitError && <p role="alert">{submitError}</p>}
          </div>
        )}
      </div>
      {selected && graph.data && (
        <div className="relationship-details" aria-live="polite">
          <h3>
            {graph.data.people.find((person) => String(person.entityId) === selected)?.name}의 관계
          </h3>
          {edges.filter((edge) => edge.source === selected || edge.target === selected).length ? (
            <ul>
              {edges
                .filter((edge) => edge.source === selected || edge.target === selected)
                .map((edge) => {
                  const otherId = edge.source === selected ? edge.target : edge.source
                  const other = graph.data.people.find(
                    (person) => String(person.entityId) === otherId,
                  )
                  return (
                    <li key={edge.id}>
                      <span>{other?.name}</span>
                      <span
                        className={`relationship-detail-kind relationship-detail-kind--${edge.data.kind}`}
                      >
                        {edge.data.label}
                      </span>
                    </li>
                  )
                })}
            </ul>
          ) : (
            <p>선택한 유형의 관계가 없어요.</p>
          )}
        </div>
      )}
      {active && !edges.length && (
        <p className="mt-3 text-center text-label text-text-secondary">
          {filter === 'all'
            ? '현재 진도에서 공개된 관계가 없어요.'
            : '이 유형에 해당하는 관계가 없어요.'}
        </p>
      )}
    </section>
  )
}
