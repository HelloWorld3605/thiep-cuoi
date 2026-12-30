import React, { useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'

import { GiftDialog } from './GiftDialog'

export function GiftBox({
  startOpen = false,
  qr,
  bankLines,
  coupleLabel,
}: {
  startOpen?: boolean
  qr: string
  bankLines?: string[]
  coupleLabel?: string
}) {
  const [open, setOpen] = useState(startOpen)
  const box = useRef<HTMLButtonElement>(null)
  const [opened, setOpened] = useState(startOpen)
  const still = useReducedMotion()
  const seen = useInView(box, { amount: 0.6 })
  const nudging = seen && !opened && !still

  const close = () => {
    setOpen(false)
    box.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <button
        ref={box}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen(true)
          setOpened(true)
        }}
        className="mx-auto mt-2 block cursor-pointer rounded-lg px-4 pb-1 transition-transform duration-150 ease-paper focus-visible:outline-2 focus-visible:outline-wine active:scale-[0.97]"
      >
        <motion.svg
          viewBox="0 0 200 190"
          className="w-[172px] origin-bottom overflow-visible"
          aria-hidden
          animate={{ rotate: nudging ? [0, -2.5, 2.5, -1.5, 0] : 0 }}
          transition={
            nudging
              ? { duration: 0.6, delay: 1, repeat: Infinity, repeatDelay: 4, ease: 'easeInOut' }
              : { duration: 0.15 }
          }
        >
          <rect x="24" y="82" width="152" height="104" className="fill-label" />
          <text
            x="100"
            y="150"
            textAnchor="middle"
            className="fill-rosegold font-hy text-[44px] font-semibold"
          >
            囍
          </text>
          <motion.g
            initial={false}
            animate={open ? { y: -20, x: -10, rotate: still ? 0 : -9 } : { y: 0, x: 0, rotate: 0 }}
            transition={{ duration: still ? 0 : 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            <rect x="16" y="56" width="168" height="28" className="fill-wine" />
            <g className="fill-wine stroke-cream" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M96 52 C 70 60, 46 50, 50 32 C 54 16, 84 26, 96 46 Z" />
              <path d="M104 52 C 130 60, 154 50, 150 32 C 146 16, 116 26, 104 46 Z" />
              <rect x="91" y="42" width="18" height="15" rx="5" />
            </g>
          </motion.g>
        </motion.svg>
        <span className="mt-2 block text-[18px] italic text-wine">Nhấn để mở</span>
      </button>

      <AnimatePresence>
        {open && (
          <GiftDialog
            qr={qr}
            bankLines={bankLines}
            coupleLabel={coupleLabel}
            onClose={close}
          />
        )}
      </AnimatePresence>
    </>
  )
}
