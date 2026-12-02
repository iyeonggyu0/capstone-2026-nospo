/** 로딩 중인 자리만 표시하며, 움직임 축소 설정을 존중한다. */
export const Skeleton = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-lg bg-control-neutral motion-reduce:animate-none ${className}`}
  />
)

export const SkeletonGroup = ({ label, className = '', children }) => (
  <div role="status" aria-label={label} aria-busy="true" className={className}>
    <span className="sr-only">{label}</span>
    {children}
  </div>
)

export const BookRowSkeleton = () => (
  <SkeletonGroup
    label="도서를 불러오고 있어요"
    className="flex items-center gap-3 rounded-xl border border-border p-3"
  >
    <Skeleton className="size-12 shrink-0" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
    <Skeleton className="h-8 w-16 rounded-full" />
  </SkeletonGroup>
)

export const BookGridSkeleton = () => (
  <SkeletonGroup label="도서를 불러오고 있어요" className="grid grid-cols-2 gap-x-3 gap-y-[18px]">
    {Array.from({ length: 2 }, (_, i) => (
      <div key={i} className="space-y-2">
        <Skeleton className="aspect-[169/223] w-full rounded-xl" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    ))}
  </SkeletonGroup>
)

export const CalendarSkeleton = ({ count = 35 }) => (
  <SkeletonGroup
    label="독서 기록을 불러오고 있어요"
    className="mt-3 grid grid-cols-7 gap-x-1 gap-y-3"
  >
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex flex-col items-center gap-1">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-3 w-3" />
      </div>
    ))}
  </SkeletonGroup>
)

export const HomeBookSkeleton = () => (
  <SkeletonGroup
    label="읽고 있는 책을 불러오고 있어요"
    className="flex items-center gap-4 py-[18px]"
  >
    <Skeleton className="h-[144px] w-[100px] shrink-0 rounded-xl" />
    <div className="flex h-[144px] flex-1 flex-col gap-3">
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-5 w-4/5" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="mt-auto h-1 w-full" />
      <Skeleton className="h-[38px] w-full" />
    </div>
  </SkeletonGroup>
)

export const PageSkeleton = ({
  page,
  month = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(
    new Date(),
  ),
}) => (
  <div className="space-y-6 px-5 pt-5">
    {page === 'home' ? (
      <h1 className="mt-4 text-headline font-bold">
        오늘의 이야기,
        <br />
        어디까지 왔나요?
      </h1>
    ) : (
      <SkeletonGroup label="화면을 불러오고 있어요">
        <Skeleton className="h-6 w-36" />
      </SkeletonGroup>
    )}
    {page === 'home' && (
      <>
        <HomeBookSkeleton />
        <h2 className="text-title font-bold">
          {typeof month === 'number' ? `${month}월` : month}의 읽기
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <h2 className="text-body font-medium">이번 주의 독서 리듬</h2>
        <SkeletonGroup
          label="주간 독서 기록을 불러오고 있어요"
          className="flex h-[69px] items-end gap-2"
        >
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-10 flex-1" />
          ))}
        </SkeletonGroup>
      </>
    )}
    {page === 'wiki' && <BookGridSkeleton />}
    {page === 'reading' && (
      <div className="rounded-xl border border-border p-3">
        <CalendarSkeleton />
      </div>
    )}
    {(page === 'wiki' || page === 'reading') && (
      <div className="absolute right-5 bottom-[90px] left-5 z-10 bg-surface">
        <BookRowSkeleton />
      </div>
    )}
    {page === 'my' && (
      <SkeletonGroup label="회원 정보를 불러오고 있어요" className="space-y-4">
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
        <Skeleton className="h-16" />
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </SkeletonGroup>
    )}
  </div>
)

/** 목록 항목의 제목과 보조 정보가 로딩 중임을 표시한다. */
export const ListRowsSkeleton = ({ label = '목록을 불러오고 있어요', count = 4 }) => (
  <SkeletonGroup label={label} className="space-y-4 py-3">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="flex min-h-14 items-center gap-3">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-8 w-16 rounded-full" />
      </div>
    ))}
  </SkeletonGroup>
)

/** 검수 상세의 도서와 진행 단계 자리다. */
export const ReviewDetailSkeleton = () => (
  <SkeletonGroup label="검수 내용을 불러오고 있어요" className="space-y-5">
    <div className="flex gap-3 rounded-xl bg-canvas p-3">
      <Skeleton className="h-24 w-[72px] shrink-0" />
      <div className="flex-1 space-y-3 pt-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
    {[0, 1, 2].map((item) => (
      <div key={item} className="flex gap-3">
        <Skeleton className="size-7 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2 pb-6">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
    ))}
  </SkeletonGroup>
)
