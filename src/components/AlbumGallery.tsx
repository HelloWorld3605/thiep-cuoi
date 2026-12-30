import React, { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import type { AlbumPhoto } from '../shared/wedding/config'

/** Album ảnh cưới dạng Coverflow 3D theo tông màu wine / rosegold / cream. */
export function AlbumGallery({
  photos,
  paused,
  onSelect,
}: {
  photos: AlbumPhoto[]
  paused?: boolean
  onSelect: (index: number) => void
}) {
  const [cur, setCur] = useState(0)
  const startX = useRef<number | null>(null)
  const count = photos.length

  useEffect(() => {
    if (count <= 1 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setCur((prev) => (prev + 1) % count)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [count, paused, cur])

  if (count === 0) return null

  const go = (next: number) => setCur(((next % count) + count) % count)

  return (
    <div className="select-none">
      <div
        tabIndex={0}
        aria-label="Album ảnh cưới"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(cur + 1)
          else if (e.key === 'ArrowLeft') go(cur - 1)
        }}
        onPointerDown={(e) => {
          startX.current = e.clientX
        }}
        onPointerUp={(e) => {
          if (startX.current === null) return
          const dx = e.clientX - startX.current
          startX.current = null
          if (Math.abs(dx) > 30) go(cur + (dx < 0 ? 1 : -1))
        }}
        className="relative mx-auto aspect-[2/3] w-[60%] cursor-grab outline-none [perspective:900px] [transform-style:preserve-3d] touch-pan-y active:cursor-grabbing"
      >
        {photos.map((photo, i) => {
          let offset = i - cur
          if (offset > count / 2) offset -= count
          if (offset < -count / 2) offset += count
          const abs = Math.abs(offset)
          const visible = abs <= 2
          const active = offset === 0

          return (
            <button
              key={photo.src}
              type="button"
              aria-label={active ? `Phóng to ${photo.caption}` : `Xem ${photo.caption}`}
              onClick={() => (active ? onSelect(i) : go(i))}
              className="absolute inset-0 block cursor-pointer overflow-hidden rounded-xl border border-wine/20 bg-cream p-0 shadow-[0_10px_24px_rgba(66,0,15,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine"
              style={{
                transform: `translateX(${offset * 56}%) translateZ(${-abs * 115}px) rotateY(${-offset * 26}deg)`,
                zIndex: 10 - abs,
                opacity: visible ? 1 : 0,
                pointerEvents: visible ? 'auto' : 'none',
                filter: active ? 'none' : 'brightness(0.84) saturate(0.92)',
                transition: 'transform 0.65s cubic-bezier(0.2, 0.7, 0.2, 1), opacity 0.55s ease, filter 0.55s ease',
              }}
            >
              <img
                src={photo.thumb}
                alt={photo.caption}
                loading="lazy"
                decoding="async"
                draggable={false}
                onError={(e) => {
                  const img = e.currentTarget
                  if (!img.dataset.fallback) {
                    img.dataset.fallback = '1'
                    img.src = photo.src
                  }
                }}
                className="h-full w-full object-cover"
              />
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          aria-label="Ảnh trước"
          onClick={() => go(cur - 1)}
          className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-wine/30 text-wine transition-colors hover:bg-wine hover:text-cream"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
        </button>
        <span className="min-w-[52px] text-[15px] font-semibold tracking-wider text-wine tabular-nums">
          {cur + 1} / {count}
        </span>
        <button
          type="button"
          aria-label="Ảnh sau"
          onClick={() => go(cur + 1)}
          className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-wine/30 text-wine transition-colors hover:bg-wine hover:text-cream"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
        </button>
      </div>
      <p className="mt-1 text-[14px] italic text-ink/70">Chạm vào ảnh để phóng to</p>
    </div>
  )
}
