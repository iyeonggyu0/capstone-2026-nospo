import { groupError } from '../api/wiki'
import { useGroupList, useSubmitGroups } from '../hooks/useGroupQueries'
import { applyWikiContext } from '../utils'
import { GroupListScreen } from './GroupListScreen'
import { PREVIEW_BOOK, PREVIEW_GROUP_ITEMS, PREVIEW_PERSON_COUNT } from '../previewGroups'

/**
 * 도서의 단체 목록을 조회해 목록 화면에 전달하고, 새 단체 제출 요청을 처리한다.
 * 제출은 선택한 도서 ID에 연결되며, 제출한 제안은 관리자 검토 대기 상태가 된다.
 * 이동 때 넘어온 진도(`position`)가 있으면 서버가 준 도서 정보의 진도와 안내 문구를 그 값으로 바꿔 보여준다.
 *
 * @param {object} props 컴포넌트 props
 * @param {string | null} [props.editionId] 단체 목록을 볼 도서 식별자(이동 때 넘어온 `bookId`)
 * @param {number | object} [props.position] 이동 때 넘어온 진도. 있으면 서버가 준 진도보다 우선한다.
 * @param {'CREATE' | 'UPDATE'} [props.wikiMode] 이동 때 넘어온 작성 방식. 상단 진도 배지의 `등록`·`수정` 문구에 쓴다.
 * @param {object} [props.detailState] 단체 카드를 눌러 상세 화면으로 이동할 때 함께 넘길 도서·진도·작성 방식 값
 * @param {string | null} [props.mode] `view`이면 보기 상태, 그 외(없음 포함)는 처음부터 편집 상태
 * @param {(value: string) => void} [props.onCategoryChange] 유형 칩(인물·단체)을 눌렀을 때 실행. 이동은 부모(페이지)가 처리한다.
 * @param {(result: { proposalId?: string }) => void} [props.onSubmitted] 검수 제출이 성공했을 때 서버 응답과 함께 실행. 이동은 부모(페이지)가 처리한다.
 * @param {() => void} [props.onLeave] `저장 안함`·`임시 저장`을 끝낸 뒤 실행. 이전 화면으로 이동하는 일은 부모(페이지)가 처리한다.
 */
export const GroupListContainer = ({
  editionId,
  position,
  wikiMode,
  detailState,
  mode,
  onCategoryChange,
  onSubmitted,
  onLeave,
  preview = false,
}) => {
  const showPreview = import.meta.env.DEV && preview
  const query = useGroupList(editionId, { enabled: !showPreview })
  const submit = useSubmitGroups()
  const book = applyWikiContext(showPreview ? PREVIEW_BOOK : query.data?.book, {
    position,
    wikiMode,
  })
  // 서버가 주는 인원수는 현재 진도 이후의 구성원까지 센 값이라, 존재가 드러나지 않도록 서버 단체의 인원수는 숨긴다.
  // 새로 추가한 단체의 인원(0명)은 화면에서 직접 만든 값이라 그대로 보여준다.
  const items = (showPreview ? PREVIEW_GROUP_ITEMS : query.data?.items)?.map((group) => ({
    ...group,
    memberCount: undefined,
  }))
  let status = 'ready'
  if (!showPreview && query.isPending) status = 'loading'
  else if (!showPreview && query.isError) status = 'error'

  return (
    <GroupListScreen
      book={book}
      detailState={detailState}
      editionId={editionId}
      episodeUnit={book?.episodeUnit}
      groups={items}
      isSubmitting={submit.isPending}
      mode={mode === 'view' ? 'view' : 'edit'}
      onCategoryChange={onCategoryChange}
      onLeave={onLeave}
      onRetry={() => query.refetch()}
      onSubmit={async ({ addedGroups, removedGroupIds }) => {
        if (showPreview) return
        const result = await submit.mutateAsync({
          editionId,
          groups: addedGroups,
          removedGroupIds,
        })
        onSubmitted?.(result)
      }}
      personCount={showPreview ? PREVIEW_PERSON_COUNT : query.data?.personCount}
      status={status}
      submitError={submit.isError ? groupError(submit.error) : undefined}
    />
  )
}
