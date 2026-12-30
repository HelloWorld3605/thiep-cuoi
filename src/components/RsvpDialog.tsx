import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'

const STORAGE_KEY = 'nam-cuong-minh-hue-rsvp'

export function RsvpDialog({
  open,
  sheetUrl,
  defaultName,
  onClose,
}: {
  open: boolean
  sheetUrl?: string
  defaultName?: string | null
  onClose: () => void
}) {
  const [name, setName] = useState(defaultName || '')
  const [attend, setAttend] = useState<'yes' | 'no' | ''>('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const closeButton = useRef<HTMLButtonElement>(null)
  const latestClose = useRef(onClose)
  latestClose.current = onClose
  const still = useReducedMotion()

  useEffect(() => {
    if (!open) return
    if (defaultName && !name) setName(defaultName)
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
  }, [open, defaultName, name])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || !attend) {
      setNote('Vui lòng nhập tên và chọn một lựa chọn.')
      return
    }
    setSubmitting(true)
    const payload = {
      type: 'rsvp',
      name: trimmed,
      attend: attend === 'yes' ? 'Có' : 'Không',
      time: new Date().toISOString(),
    }
    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
      const next = Array.isArray(existing) ? [payload, ...existing] : [payload]
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
    if (sheetUrl) {
      try {
        await fetch(sheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          body: JSON.stringify(payload),
        })
      } catch {
        // Bỏ qua lỗi mạng khi gửi nền
      }
    }
    setSubmitting(false)
    setNote(
      attend === 'yes'
        ? 'Cảm ơn bạn! Hẹn gặp bạn tại tiệc cưới nhé.'
        : 'Cảm ơn bạn đã báo tin cho chúng mình.'
    )
    setAttend('')
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-night/80 p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.form
            onSubmit={submit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rsvp-title"
            className="relative w-full max-w-[340px] border border-rosegold/35 bg-label px-7 pb-8 pt-11 text-cream shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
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
              className="absolute right-1 top-1 grid h-11 w-11 cursor-pointer place-items-center text-rosegold transition-colors hover:text-cream"
            >
              <X aria-hidden strokeWidth={1.5} className="h-6 w-6" />
            </button>

            <h3
              id="rsvp-title"
              className="text-center font-script text-[38px] font-normal leading-[1.2] text-rosegold"
            >
              Xác nhận tham dự
            </h3>
            <p className="mt-2 text-center text-[15px] italic text-cream/85">
              Quý khách vui lòng cho chúng mình biết mình có thể đến chung vui hay không nhé.
            </p>

            <label className="mt-5 block">
              <span className="text-[15px] font-semibold text-rosegold">Tên của bạn</span>
              <input
                required
                maxLength={60}
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setNote('')
                }}
                placeholder="Nhập tên của bạn"
                className="mt-1.5 block w-full rounded-none border-b border-rosegold/55 bg-cream/95 px-3 py-2 text-[17px] text-ink outline-none focus:border-rosegold"
              />
            </label>

            <fieldset className="mt-4 space-y-2.5">
              <legend className="sr-only">Tham dự</legend>
              <label className="flex cursor-pointer items-center gap-3 border border-rosegold/35 px-3.5 py-2.5 transition-colors has-[:checked]:border-rosegold has-[:checked]:bg-cream/10">
                <input
                  type="radio"
                  name="rsvp-attend"
                  value="yes"
                  checked={attend === 'yes'}
                  onChange={() => {
                    setAttend('yes')
                    setNote('')
                  }}
                  className="h-4 w-4 accent-[#ecb7a6]"
                />
                <span className="text-[16px]">Có, tôi sẽ tham dự</span>
              </label>
              <label className="flex cursor-pointer items-center gap-3 border border-rosegold/35 px-3.5 py-2.5 transition-colors has-[:checked]:border-rosegold has-[:checked]:bg-cream/10">
                <input
                  type="radio"
                  name="rsvp-attend"
                  value="no"
                  checked={attend === 'no'}
                  onChange={() => {
                    setAttend('no')
                    setNote('')
                  }}
                  className="h-4 w-4 accent-[#ecb7a6]"
                />
                <span className="text-[16px]">Rất tiếc, tôi không thể tham dự</span>
              </label>
            </fieldset>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 inline-flex min-h-11 w-full cursor-pointer items-center justify-center bg-rosegold px-6 text-[17px] font-semibold text-label transition-transform duration-150 hover:bg-cream active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'Đang gửi...' : 'Gửi xác nhận'}
            </button>

            {note && (
              <p role="status" className="mt-3 text-center text-[15px] italic text-rosegold">
                {note}
              </p>
            )}
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
