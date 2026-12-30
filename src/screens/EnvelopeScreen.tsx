import React, { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

import { ASSETS } from '../shared/wedding/assets'
import { getWeddingConfig } from '../shared/wedding/config'
import { Hero } from '../shared/wedding/Hero'

type Props = {
  state?: 'sealed' | 'opening'
  hint?: string
  onOpened?: () => void
}

export default function EnvelopeScreen({
  state = 'sealed',
  hint = 'Nhấn để mở thiệp',
  onOpened,
}: Props) {
  const cfg = getWeddingConfig()
  const [tapped, setTapped] = useState(false)
  const [gone, setGone] = useState(false)
  const still = useReducedMotion()
  const opening = tapped || state === 'opening'

  const finish = () => {
    if (!opening) return
    setGone(true)
    onOpened?.()
  }

  return (
    <main className="h-svh overflow-hidden bg-night">
      <div className="relative mx-auto h-full w-full max-w-[430px] overflow-hidden">
        {/* As long as the invitation, so its paper texture falls in the same place. */}
        <div aria-hidden={!opening} className="paper h-[6948px]">
          <motion.div
            className="origin-top"
            initial={false}
            animate={{ scale: opening || still ? 1 : 1.05 }}
            transition={still ? { duration: 0 } : { ...SWING, delay: 0.35, duration: 1.1 }}
          >
            <Hero groom={cfg.groom} bride={cfg.bride} />
          </motion.div>
        </div>

        {!gone && (
          <div className="absolute inset-0 overflow-hidden [perspective:1400px]">
            <motion.img
              src={ASSETS.envelopePaper}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              initial={false}
              animate={{ opacity: opening ? 0 : 1 }}
              transition={
                still ? { duration: 0.2 } : { duration: 0.7, delay: 0.45, ease: 'easeOut' }
              }
            />
            {/* Both flaps are drawn in the same frame, so their tips meet at its centre. */}
            <motion.img
              src={ASSETS.flapLeft}
              alt=""
              className="absolute left-[-6%] top-0 h-full w-[112%] max-w-none will-change-transform origin-left drop-shadow-[0_5px_10px_rgba(0,0,0,0.45)]"
              initial={false}
              animate={still ? { opacity: opening ? 0 : 1 } : { rotateY: opening ? -96 : 0 }}
              transition={still ? { duration: 0.2 } : SWING}
            />
            <motion.img
              src={ASSETS.flapRight}
              alt=""
              className="absolute left-[-6%] top-0 h-full w-[112%] max-w-none will-change-transform origin-right drop-shadow-[0_5px_10px_rgba(0,0,0,0.45)]"
              initial={false}
              animate={still ? { opacity: opening ? 0 : 1 } : { rotateY: opening ? 96 : 0 }}
              // A beat behind the left one, so the two do not move as one piece.
              transition={still ? { duration: 0.2 } : { ...SWING, delay: 0.32 }}
              onAnimationComplete={finish}
            />

            <motion.div
              className="absolute inset-0"
              initial={false}
              animate={
                still
                  ? { opacity: opening ? 0 : 1 }
                  : {
                      opacity: opening ? 0 : 1,
                      y: opening ? -34 : 0,
                      scale: opening ? 1.12 : 1,
                      rotate: opening ? -5 : 0,
                    }
              }
              transition={{ duration: still ? 0.2 : 0.45, ease: [0.23, 1, 0.32, 1] }}
            >
              {cfg.guestName && (
                <div className="pointer-events-none absolute inset-x-0 top-[24%] px-6 text-center text-rosegold">
                  <p className="text-[16px] italic tracking-wide opacity-90">Trân trọng kính mời</p>
                  <p className="mt-1 font-script text-[clamp(30px,9vw,40px)] leading-[1.2] text-cream drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                    {cfg.guestName}
                  </p>
                </div>
              )}
              <div className="absolute left-1/2 top-[50.3%] w-1/2 -translate-x-1/2 -translate-y-1/2">
                <button
                  type="button"
                  aria-label={hint}
                  disabled={opening}
                  onClick={() => setTapped(true)}
                  className="block w-full cursor-pointer rounded-full outline-offset-[-12px] transition-transform duration-150 ease-paper focus-visible:outline-2 focus-visible:outline-cream active:scale-95"
                >
                  <img
                    src={ASSETS.seal}
                    alt=""
                    className="w-full drop-shadow-[0_8px_12px_rgba(0,0,0,0.5)]"
                  />
                </button>
              </div>
              <p className="pointer-events-none absolute inset-x-0 top-[69%] text-center text-[19px] italic text-rosegold">
                {hint}
              </p>
            </motion.div>
          </div>
        )}
      </div>
    </main>
  )
}

/** The one ceremonial movement in the invitation, so it is allowed to take its time. */
const SWING = {
  duration: 1.25,
  delay: 0.25,
  ease: [0.65, 0, 0.2, 1] as [number, number, number, number],
}
