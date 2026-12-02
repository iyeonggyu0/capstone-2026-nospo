import { Button } from '@/components/common-ui'

/** 검색과 서재에서 공통으로 쓰는 읽기 지점 설정 모달이다. */
export const ReadingPositionDialog = ({
  title,
  unit,
  maximum,
  value,
  onChange,
  onSubmit,
  onCancel,
  busy,
  error,
  submitText,
}) => (
  <div
    className="fixed inset-0 z-30 flex items-center justify-center bg-text-primary/35 px-9"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onCancel()
    }}
  >
    <form
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-position-title"
      onSubmit={onSubmit}
      className="w-full max-w-[318px] rounded-xl bg-surface p-6 shadow-xl"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="reading-position-title" className="text-title font-bold">
          읽기 지점 설정
        </h2>
        <button
          type="button"
          aria-label="읽기 지점 설정 닫기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-text-secondary hover:bg-control-neutral"
          disabled={busy}
          onClick={onCancel}
        >
          ×
        </button>
      </div>
      <p className="mt-1 text-label text-text-secondary">읽은 내용만 위키에서 표시돼요!</p>
      <p className="mt-5 text-body font-medium">{title}</p>
      <label className="mt-4 flex items-center gap-2 whitespace-nowrap text-text-secondary">
        <span className="shrink-0 text-label">읽은 지점</span>
        <input
          aria-label="읽은 지점"
          type="number"
          min="0"
          max={maximum}
          inputMode="numeric"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 min-w-0 flex-1 rounded-lg border border-border px-3 text-body text-text-primary"
        />
        <span className="shrink-0 text-label">{unit}</span>
      </label>
      <p className="mt-2 text-caption text-text-secondary">
        {maximum
          ? `전체 ${maximum.toLocaleString('ko-KR')}${unit}`
          : `전체 ${unit === '화' ? '회차' : '페이지'} 정보가 없어요.`}
      </p>
      {error && (
        <p role="alert" className="mt-3 text-caption text-red-error">
          {error}
        </p>
      )}
      <Button className="mt-5" type="submit" disabled={busy} text={submitText} />
      <button
        type="button"
        className="mt-2 min-h-9 w-full text-label text-text-secondary"
        disabled={busy}
        onClick={onCancel}
      >
        취소
      </button>
    </form>
  </div>
)
