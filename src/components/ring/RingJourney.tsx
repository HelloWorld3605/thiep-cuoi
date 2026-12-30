import React, { useEffect, useRef } from 'react'

/**
 * Chiếc nhẫn cầu hôn Evermore thật (64 khung hình xoay 360° từ /images/spin/00.webp..63.webp).
 * Đặt trực tiếp bên trong `.paper` để trình duyệt cuộn đồng bộ mượt mà tuyệt đối.
 * Khi cuộn, nhẫn bay vòng cung mềm mại qua từng điểm nhấn và khi tới lịch sẽ
 * hội tụ về góc 0° chính diện, căn tâm vòng đai trùng khít với tâm số ngày cưới (17).
 */
const FRAME_COUNT = 64
const BASE = 180
const IMG_W = 640
const IMG_H = 798
const IMG_ASPECT = IMG_W / IMG_H
/** Đường kính ngoài đai nhẫn / chiều cao ảnh (đo trực tiếp từ 00.webp: 571/798). */
const OUTER_BAND_RATIO = 0.7155
/** Tâm lỗ tròn của đai nhẫn trong canvas vuông BASE x BASE (x=51.0%, y=60.59%). */
const BAND_OFFSET_X = (0.51 - 0.5) * IMG_ASPECT
const BAND_OFFSET_Y = 0.6059 - 0.5

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

interface SlotMetric {
  id: string
  isDay: boolean
  x: number
  y: number
  size: number
  rotDeg: number
  T: number
}

type FrameBitmap = ImageBitmap | HTMLImageElement

export function RingJourney({
  containerRef,
  onLanded,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>
  onLanded: (landed: boolean) => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onLandedRef = useRef(onLanded)
  onLandedRef.current = onLanded

  useEffect(() => {
    const container = containerRef.current
    const box = boxRef.current
    const canvas = canvasRef.current
    if (!container || !box || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
    const R = Math.round(BASE * dpr)
    canvas.width = R
    canvas.height = R
    const drawH = R
    const drawW = R * IMG_ASPECT
    const drawX = (R - drawW) / 2

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const frames: (FrameBitmap | null)[] = new Array(FRAME_COUNT).fill(null)
    let dirty = true
    let lastDrawKey = ''
    let destroyed = false

    const nearestFrame = (idx: number): FrameBitmap | null => {
      for (let d = 0; d < FRAME_COUNT; d++) {
        if (idx - d >= 0 && frames[idx - d]) return frames[idx - d]
        if (idx + d < FRAME_COUNT && frames[idx + d]) return frames[idx + d]
      }
      return null
    }

    const drawFrame = (deg: number) => {
      const q = ((deg % 180) + 180) % 180
      const back = q > 90
      const angle = back ? 180 - q : q
      const idx = Math.round((angle / 90) * (FRAME_COUNT - 1))
      const key = `${idx}|${back ? 1 : 0}`
      if (key === lastDrawKey && !dirty) return
      const img = nearestFrame(idx)
      if (!img) return
      lastDrawKey = key
      dirty = false
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, R, R)
      if (back) {
        ctx.translate(R, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(img, drawX, 0, drawW, drawH)
    }

    // Thứ tự tải thông minh: khung 00 trước, rồi khung cách 4, rồi phần còn lại.
    const loadOrder: number[] = [0]
    for (let i = 4; i < FRAME_COUNT; i += 4) loadOrder.push(i)
    for (let i = 1; i < FRAME_COUNT; i++) {
      if (i % 4 !== 0) loadOrder.push(i)
    }

    const loadOne = (i: number) => {
      if (destroyed) return
      const url = `/images/spin/${String(i).padStart(2, '0')}.webp`
      const im = new Image()
      im.decoding = 'async'
      im.src = url
      const ready = im.decode
        ? im.decode()
        : new Promise<void>((res, rej) => {
            im.onload = () => res()
            im.onerror = () => rej(new Error('load failed'))
          })
      ready
        .then(() => {
          if (destroyed) return null
          if (typeof createImageBitmap === 'function') {
            return createImageBitmap(im, {
              resizeWidth: Math.round(drawW),
              resizeHeight: Math.round(drawH),
              resizeQuality: 'high',
            }).catch(() => im)
          }
          return im
        })
        .then((bmp) => {
          if (destroyed || !bmp) return
          frames[i] = bmp
          dirty = true
          if (i === 0) {
            box.style.opacity = '1'
            if (still) placeStaticDay()
          }
        })
        .catch(() => {})
    }

    // Khung 00 ưu tiên cao nhất
    loadOne(0)
    const preloadTimer = window.setTimeout(() => {
      for (let k = 1; k < loadOrder.length; k++) loadOne(loadOrder[k])
    }, 60)

    const measureSlots = (): { slots: SlotMetric[]; paperW: number } => {
      const paperRect = container.getBoundingClientRect()
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      const viewH = window.innerHeight
      const els = Array.from(container.querySelectorAll<HTMLElement>('[data-ring-slot]'))
      const slots: SlotMetric[] = els.map((el) => {
        const r = el.getBoundingClientRect()
        const isDay = el.dataset.ringKind === 'day'
        const cx = r.left - paperRect.left + r.width / 2
        const cy = r.top - paperRect.top + r.height / 2
        const docY = r.top + window.scrollY + r.height / 2
        let size = Number(el.dataset.size) || 72
        if (isDay) {
          const cell = el.parentElement
          const cr = cell ? cell.getBoundingClientRect() : { width: 38, height: 36 }
          const targetOuter = Math.min(cr.width * 0.94, cr.height * 1.04, 37.5)
          size = targetOuter / OUTER_BAND_RATIO
        }
        const rawT = isDay
          ? clamp(docY - viewH * 0.66, 0, maxScroll)
          : clamp(docY - viewH * 0.48, 0, maxScroll)
        return {
          id: el.dataset.ringSlot || '',
          isDay,
          x: cx,
          y: cy,
          size,
          rotDeg: Number(el.dataset.rot) || 0,
          T: rawT,
        }
      })
      for (let i = 1; i < slots.length; i++) {
        if (slots[i].T < slots[i - 1].T + 60) {
          slots[i].T = Math.min(maxScroll, slots[i - 1].T + 60)
        }
      }
      return { slots, paperW: paperRect.width }
    }

    const applyVisualFilter = (dayWeight: number) => {
      if (dayWeight >= 0.99) {
        box.style.filter =
          'brightness(1.08) contrast(1.05) drop-shadow(0 3px 6px rgba(15, 0, 4, 0.65)) drop-shadow(0 0 10px rgba(236, 183, 166, 0.5))'
      } else if (dayWeight > 0.5) {
        box.style.filter =
          'brightness(1.06) contrast(1.04) drop-shadow(0 3px 5px rgba(20, 0, 5, 0.55)) drop-shadow(0 0 8px rgba(236, 183, 166, 0.4))'
      } else {
        box.style.filter =
          'drop-shadow(0 8px 12px rgba(66, 0, 15, 0.20)) drop-shadow(0 2px 3px rgba(66, 0, 15, 0.12))'
      }
    }

    const placeStaticDay = () => {
      const { slots } = measureSlots()
      const daySlot = slots.find((s) => s.isDay) ?? slots[0]
      if (!daySlot) return
      const s = daySlot.size
      const x = daySlot.x - BAND_OFFSET_X * s
      const y = daySlot.y - BAND_OFFSET_Y * s
      drawFrame(0)
      applyVisualFilter(1)
      box.style.transform = `translate3d(${x - BASE / 2}px, ${y - BASE / 2}px, 0) scale(${s / BASE})`
      onLandedRef.current(true)
    }

    if (still) {
      drawFrame(0)
      placeStaticDay()
      const onResize = () => placeStaticDay()
      window.addEventListener('resize', onResize)
      return () => {
        destroyed = true
        window.clearTimeout(preloadTimer)
        window.removeEventListener('resize', onResize)
      }
    }

    let raf = 0
    let lastNow = performance.now()
    let smoothScroll = window.scrollY
    let idleSpin = 0
    let lastLanded = false

    const tick = (now: number) => {
      if (destroyed) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      const targetScroll = window.scrollY
      smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-dt * 10))
      if (Math.abs(targetScroll - smoothScroll) < 0.25) smoothScroll = targetScroll

      const { slots, paperW } = measureSlots()
      if (!slots.length) return

      // Tìm vị trí hiện tại trên đường bay; khi tới ngày cưới (17) thì đứng im hẳn ở đó.
      const dayIndex = slots.findIndex((s) => s.isDay)
      let a = slots[0]
      let b = slots[0]
      let t = 0
      let dir = 1
      let dayLock = 0

      if (dayIndex !== -1 && smoothScroll >= slots[dayIndex].T) {
        a = slots[dayIndex]
        b = slots[dayIndex]
        t = 0
        dayLock = 1
      } else {
        let i = 0
        while (i < slots.length - 1 && smoothScroll >= slots[i + 1].T) i++
        a = slots[i]
        b = slots[Math.min(i + 1, slots.length - 1)]
        dir = i % 2 === 0 ? 1 : -1

        if (b !== a && b.T > a.T) {
          const raw = clamp((smoothScroll - a.T) / (b.T - a.T), 0, 1)
          t = easeInOut(raw)
        } else {
          t = 0
        }

        if (b.isDay && b !== a) {
          dayLock = Math.pow(t, 2.2)
        } else if (a.isDay && b === a) {
          dayLock = 1
        }
      }

      // Khi đậu trên lịch, giữ góc xoay đứng yên chính diện 0°; chỗ khác xoay nhẹ tự nhiên.
      const landedNow = dayLock > 0.72
      if (landedNow !== lastLanded) {
        lastLanded = landedNow
        onLandedRef.current(landedNow)
      }

      if (dayLock < 0.99) {
        idleSpin = (idleSpin + dt * 26 * (1 - dayLock)) % 180
      } else {
        idleSpin = 0
      }

      const arc = Math.sin(Math.PI * t)
      const size = lerp(a.size, b.size, t) * (1 + arc * 0.24 * (1 - dayLock))

      // Vòng cung bay mềm gọn trong lề giấy, không bị cắt mép.
      const arcOffset = dir * arc * Math.min(paperW * 0.18, 72)
      const bob = Math.sin(now / 980) * 3.2 * (1 - dayLock)
      const tilt = (dir * arc * 13 + Math.sin(now / 1500) * 2.2) * (1 - dayLock)

      // Offset căn tâm vòng đai khi tiến về ô ngày cưới (đồng tâm tuyệt đối với số 17).
      const centerX = lerp(a.x, b.x, t) + arcOffset - BAND_OFFSET_X * size * dayLock
      const centerY = lerp(a.y, b.y, t) + bob - BAND_OFFSET_Y * size * dayLock

      // Góc xoay: nếu đang đi vào hoặc ra khỏi ngày cưới, hội tụ êm về bội số 180° (00.webp chính diện).
      let drawDeg: number
      if (dayLock >= 0.99) {
        drawDeg = 0
      } else if (b.isDay && b !== a) {
        const flightAngle = lerp(a.rotDeg + idleSpin, 0, t) + dir * arc * 140 * (1 - dayLock)
        drawDeg = flightAngle * (1 - dayLock)
      } else if (a.isDay && b !== a) {
        const flightAngle = lerp(0, b.rotDeg + idleSpin, t) + dir * arc * 140 * (1 - dayLock)
        drawDeg = flightAngle * (1 - dayLock)
      } else {
        drawDeg = lerp(a.rotDeg, b.rotDeg, t) + idleSpin + t * dir * 180
      }

      drawFrame(drawDeg)
      applyVisualFilter(dayLock)
      box.style.transform = `translate3d(${centerX - BASE / 2}px, ${centerY - BASE / 2}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${(size / BASE).toFixed(4)})`
    }

    raf = requestAnimationFrame(tick)

    return () => {
      destroyed = true
      cancelAnimationFrame(raf)
      window.clearTimeout(preloadTimer)
    }
  }, [containerRef])

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-30 will-change-transform"
      style={{
        width: `${BASE}px`,
        height: `${BASE}px`,
        opacity: 0,
        transition: 'opacity 0.45s ease',
        transformOrigin: 'center center',
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      <span
        className="ring-spark"
        style={{ left: '44%', top: '7%', width: '16px', height: '16px', animationDelay: '0s' }}
      />
      <span
        className="ring-spark"
        style={{ left: '54%', top: '14%', width: '11px', height: '11px', animationDelay: '1.35s' }}
      />
    </div>
  )
}
