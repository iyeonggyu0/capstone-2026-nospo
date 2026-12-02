import { useState } from 'react'

/** 긴 설명을 두 줄로 표시하고 선택하면 전체 내용을 펼친다. */
export const ExpandableDescription = ({ children, className = '' }) => {
  const [expanded, setExpanded] = useState(false)
  return (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={() => setExpanded((value) => !value)}
      className={`block w-full min-w-0 text-left break-words ${className}`}
    >
      <span className={expanded ? 'block whitespace-pre-wrap' : 'line-clamp-2 whitespace-pre-wrap'}>
        {children}
      </span>
    </button>
  )
}
