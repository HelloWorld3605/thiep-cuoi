import React from 'react'

/** Đường trang trí mảnh giữa các phần, giúp tách nhịp nội dung mà không tốn khoảng trống. */
export function SectionDivider({
  className = '',
  wide = false,
  children,
}: {
  className?: string
  wide?: boolean
  children?: React.ReactNode
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative mx-auto flex h-4 ${wide ? 'w-60' : 'w-32'} items-center justify-center gap-2 text-wine/35 ${className}`}
    >
      <span className="h-px flex-1 bg-current" />
      <span className="h-1.5 w-1.5 rotate-45 border border-current bg-wine/15" />
      <span className="h-px flex-1 bg-current" />
      {children}
    </div>
  )
}
