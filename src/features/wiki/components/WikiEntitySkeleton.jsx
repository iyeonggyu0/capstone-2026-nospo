import { Skeleton, SkeletonGroup } from '@/components/common-ui'

/** 인물·단체 목록을 불러오는 동안 실제 목록의 형태를 유지한다. */
export const WikiEntityListSkeleton = ({ kind }) => (
  <SkeletonGroup
    label={`${kind === 'characters' ? '인물' : '단체'} 목록을 불러오고 있어요`}
    className={kind === 'organizations' ? 'mt-4 grid grid-cols-2 gap-3' : 'mt-3 space-y-3'}
  >
    {Array.from({ length: kind === 'organizations' ? 2 : 3 }, (_, index) =>
      kind === 'organizations' ? (
        <div key={index} className="space-y-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ) : (
        <div key={index} className="flex min-h-16 items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ),
    )}
  </SkeletonGroup>
)

/** 인물·단체 상세 화면의 요약과 본문 자리다. */
export const WikiEntityDetailSkeleton = () => (
  <SkeletonGroup label="상세 정보를 불러오고 있어요" className="mt-5 space-y-5">
    <div className="flex justify-between">
      <Skeleton className="h-7 w-28" />
      <Skeleton className="h-7 w-20 rounded-full" />
    </div>
    <div className="flex gap-4 rounded-lg border border-border p-4">
      <Skeleton className="size-16 shrink-0" />
      <div className="flex-1 space-y-3">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-3 w-4/5" />
      </div>
    </div>
    <div className="flex gap-2">
      {[0, 1, 2].map((item) => (
        <Skeleton key={item} className="h-9 flex-1" />
      ))}
    </div>
    {[0, 1, 2].map((item) => (
      <div key={item} className="space-y-2 rounded-lg border border-border p-4">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/4" />
      </div>
    ))}
  </SkeletonGroup>
)

/** 도서와 현재 진도를 기다릴 때 위키 화면의 기본 구조를 표시한다. */
export const WikiEntityPageSkeleton = () => (
  <SkeletonGroup label="위키를 불러오고 있어요" className="space-y-5 px-5 pt-5">
    <Skeleton className="h-6 w-24" />
    <div className="flex gap-3 rounded-xl bg-canvas p-3">
      <Skeleton className="h-24 w-[72px] shrink-0" />
      <div className="flex-1 space-y-3 pt-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
    <div className="flex gap-2">
      {[0, 1, 2].map((item) => (
        <Skeleton key={item} className="h-9 flex-1" />
      ))}
    </div>
    <Skeleton className="h-6 w-28" />
    <WikiEntityListSkeleton kind="characters" />
  </SkeletonGroup>
)
