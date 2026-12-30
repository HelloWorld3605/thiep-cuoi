import React, { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Download, QrCode, X } from 'lucide-react'

export function GiftDialog({
  qr,
  bankLines = ['MB Bank', 'STK: 0123 456 789', 'Chủ TK: Nguyễn Nam Cường'],
  coupleLabel = 'Nam Cường & Minh Huệ',
  onClose,
}: {
  qr: string
  bankLines?: string[]
  coupleLabel?: string
  onClose: () => void
}) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const latestClose = useRef(onClose)
  latestClose.current = onClose
  const still = useReducedMotion()

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true })
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') latestClose.current()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = before
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-night/80 p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-title"
        className="relative w-full max-w-[330px] border border-rosegold/35 bg-label px-7 pb-8 pt-11 text-center text-cream shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        initial={{ scale: still ? 1 : 0.96 }}
        animate={{ scale: 1 }}
        exit={{ scale: still ? 1 : 0.96 }}
        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      >
        <button
          ref={closeButton}
          type="button"
          aria-label="Đóng"
          onClick={onClose}
          className="absolute right-1 top-1 grid h-11 w-11 cursor-pointer place-items-center text-rosegold transition-colors duration-150 hover:text-cream focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-rosegold"
        >
          <X aria-hidden strokeWidth={1.5} className="h-6 w-6" />
        </button>

        <h3
          id="gift-title"
          className="whitespace-nowrap font-script text-[38px] font-normal leading-[1.2] text-rosegold"
        >
          Hộp quà mừng
        </h3>

        <div className="mt-4 aspect-square w-full bg-cream p-3">
          {qr ? (
            <img src={qr} alt="Mã QR gửi quà mừng" className="h-full w-full object-contain" />
          ) : (
            <div className="grid h-full place-content-center justify-items-center gap-3 border border-dashed border-wine/50 px-6 text-wine">
              <QrCode aria-hidden strokeWidth={1} className="h-14 w-14" />
              <p className="text-balance leading-snug">Ảnh mã QR sẽ được đặt tại đây</p>
            </div>
          )}
        </div>

        {bankLines.length > 0 && (
          <div className="mt-4 space-y-0.5 border-t border-rosegold/25 pt-3 text-[16px] leading-snug text-cream/95">
            {bankLines.map((line, i) => (
              <p key={i} className={i === 1 ? 'font-semibold tracking-wide text-rosegold tabular-nums' : ''}>
                {line}
              </p>
            ))}
          </div>
        )}

        {qr && (
          <a
            href={qr}
            download="qr-mung-cuoi.jpg"
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 bg-rosegold px-5 text-[16px] font-semibold text-label transition-colors hover:bg-cream"
          >
            <Download className="h-4 w-4" strokeWidth={1.8} />
            Lưu ảnh QR
          </a>
        )}

        <p className="mt-4 whitespace-nowrap font-script text-[25px] leading-[1.3] text-rosegold">
          {coupleLabel}
        </p>
      </motion.div>
    </motion.div>
  )
}
