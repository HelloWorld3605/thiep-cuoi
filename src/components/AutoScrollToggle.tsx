import React, { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

const SCROLL_SPEED = 58 // px/s
const PAUSE_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'PageDown',
  'PageUp',
  ' ',
  'Spacebar',
  'Home',
  'End',
])

/** Nút bật/tắt tự cuộn êm theo nhịp bay của chim; tự dừng ngay khi người dùng chạm hoặc mở hộp thoại. */
export function AutoScrollToggle({ paused = false }: { paused?: boolean }) {
  const btnRef = useRef<HTMLButtonElement>(null)
  const [active, setActive] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches)
      if (e.matches) setActive(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (paused && active) setActive(false)
  }, [paused, active])

  useEffect(() => {
    if (!active) return

    let raf = 0
    let lastNow = performance.now()
    let carry = 0

    const stop = () => setActive(false)

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null
      if (btnRef.current && target && btnRef.current.contains(target)) return
      stop()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (PAUSE_KEYS.has(e.key)) stop()
    }

    const onFocusIn = (e: FocusEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') stop()
    }

    const step = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

      if (window.scrollY >= maxScroll - 1) {
        setActive(false)
        return
      }

      carry += SCROLL_SPEED * dt
      const px = Math.floor(carry)
      if (px >= 1) {
        carry -= px
        const nextY = Math.min(maxScroll, window.scrollY + px)
        window.scrollTo(0, nextY)
        if (nextY >= maxScroll - 1) {
          setActive(false)
          return
        }
      }

      raf = requestAnimationFrame(step)
    }

    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('focusin', onFocusIn)
    raf = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('focusin', onFocusIn)
    }
  }, [active])

  if (reducedMotion) return null

  const handleToggle = () => {
    if (active) {
      setActive(false)
      return
    }
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    if (maxScroll - window.scrollY < 8) {
      window.scrollTo({ top: 0 })
    }
    setActive(true)
  }

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleToggle}
      aria-pressed={active}
      aria-label={active ? 'Dừng cuộn' : 'Tự cuộn'}
      title={active ? 'Dừng cuộn' : 'Tự cuộn'}
      className={`fixed bottom-4 right-4 z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[14px] font-medium shadow-[0_6px_18px_rgba(66,0,15,0.22)] backdrop-blur-sm transition-[background-color,color,border-color,transform] duration-200 ease-paper active:scale-[0.96] sm:right-[max(16px,calc(50%-202px))] ${
        active
          ? 'border-rosegold/50 bg-wine text-cream hover:bg-label'
          : 'border-wine/35 bg-cream/92 text-wine hover:border-wine/60 hover:bg-cream'
      }`}
    >
      {active ? (
        <Pause className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
      ) : (
        <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
      )}
      <span className="leading-none">{active ? 'Dừng cuộn' : 'Tự cuộn'}</span>
    </button>
  )
}
