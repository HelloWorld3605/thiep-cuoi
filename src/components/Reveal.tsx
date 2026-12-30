import React from 'react'
import { motion } from 'framer-motion'

/** Rises into place the first time it is scrolled to. */
export function Reveal({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  )
}

/** Flowers and lace, sliding in from the edge they hang off. */
export function Drift({
  from,
  src,
  className,
}: {
  from: 'left' | 'right'
  src: string
  className?: string
}) {
  return (
    <motion.img
      src={src}
      alt=""
      className={className}
      initial={{ opacity: 0, x: from === 'left' ? -44 : 44 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 1.1, ease: [0.23, 1, 0.32, 1] }}
    />
  )
}
