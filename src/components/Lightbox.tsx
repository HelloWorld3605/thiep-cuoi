import React, { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

export interface LightboxItem {
  src: string
  caption?: string
}

export function Lightbox({
  images,
  index,
  onChange,
  onClose,
}: {
  images: LightboxItem[]
  index: number | null
  onChange: (nextIndex: number) => void
  onClose: () => void
}) {
  const startX = useRef<number | null>(null)
  const latestClose = useRef(onClose)
  const latestChange = useRef(onChange)
  latestClose.current = onClose
  latestChange.current = onChange

  useEffect(() => {
    if (index === null || images.length === 0) return
    const root = document.documentElement
    const prev = root.style.overflow
    root.style.overflow = 'hidden'

    // Tải trước ảnh kế bên
    const prevIdx = (index - 1 + images.length) % images.length
    const nextIdx = (index + 1) % images.length
    ;[prevIdx, nextIdx].forEach((k) => {
      const im = new Image()
      im.src = images[k].src
    })

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') latestClose.current()
      else if (e.key === 'ArrowRight' && images.length > 1) latestChange.current(nextIdx)
      else if (e.key === 'ArrowLeft' && images.length > 1) latestChange.current(prevIdx)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [index, images])

  const open = index !== null && images[index] != null
  const current = open ? images[index] : null
  const hasMultiple = images.length > 1

  return (
    <AnimatePresence>
      {open && current && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh lớn"
          className="fixed inset-0 z-50 flex items-center justify-center bg-night/92 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
          onPointerDown={(e) => {
            startX.current = e.clientX
          }}
          onPointerUp={(e) => {
            if (startX.current === null || !hasMultiple) return
            const dx = e.clientX - startX.current
            startX.current = null
            if (Math.abs(dx) > 42) {
              const delta = dx < 0 ? 1 : -1
              onChange((index + delta + images.length) % images.length)
            }
          }}
        >
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-label/70 text-cream transition-colors hover:bg-wine"
          >
            <X className="h-6 w-6" strokeWidth={1.6} />
          </button>

          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={(e) => {
                  e.stopPropagation()
                  onChange((index - 1 + images.length) % images.length)
                }}
                className="absolute left-2 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-label/65 text-cream transition-colors hover:bg-wine"
              >
                <ChevronLeft className="h-6 w-6" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                aria-label="Ảnh sau"
                onClick={(e) => {
                  e.stopPropagation()
                  onChange((index + 1) % images.length)
                }}
                className="absolute right-2 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-label/65 text-cream transition-colors hover:bg-wine"
              >
                <ChevronRight className="h-6 w-6" strokeWidth={1.6} />
              </button>
            </>
          )}

          <motion.img
            key={current.src}
            src={current.src}
            alt={current.caption || 'Ảnh cưới'}
            className="max-h-[84vh] max-w-[92vw] select-none rounded-md object-contain shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
            initial={{ opacity: 0.4, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            draggable={false}
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-[15px] tracking-wider text-rosegold">
            {current.caption && <span className="mr-2 italic">{current.caption}</span>}
            <span className="tabular-nums">
              {index + 1} / {images.length}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
