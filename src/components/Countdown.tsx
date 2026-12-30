import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

export function Countdown({ targetIso = '2027-01-17T12:00:00+07:00' }: { targetIso?: string }) {
  const targetMs = new Date(targetIso).getTime()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const left = Math.max(0, Math.floor((targetMs - now) / 1000))
  const parts = [
    ['Ngày', Math.floor(left / 86400)],
    ['Giờ', Math.floor(left / 3600) % 24],
    ['Phút', Math.floor(left / 60) % 60],
    ['Giây', left % 60],
  ] as const

  return (
    <dl className="mb-5 mt-3 grid grid-cols-4" role="timer">
      {parts.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-[16px]">{label}</dt>
          <dd className="text-[40px] leading-tight tabular-nums text-wine">
            <motion.span
              key={value}
              className="block"
              initial={{ y: -5, opacity: 0.35 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              {String(value).padStart(2, '0')}
            </motion.span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
