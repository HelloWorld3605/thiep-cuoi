import React from 'react'

import { ASSETS } from './assets'

/** Màn hình đầu tiên: tên cô dâu chú rể phía trên và khung vòm hoa vừa trọn 1 khung hình (mobile & desktop). */
export function Hero({
  groom = 'Nam Cường',
  bride = 'Minh Huệ',
}: {
  groom?: string
  bride?: string
} = {}) {
  return (
    <section className="relative flex flex-col items-center pb-3 pt-10">
      <h1 className="relative z-10 px-4 text-center font-script text-[clamp(28px,8.4vw,38px)] font-normal leading-[1.2] text-wine">
        <span className="inline-block">{groom}</span>{' '}
        <span className="inline-block text-[0.88em]">&amp;</span>{' '}
        <span className="inline-block">{bride}</span>
      </h1>

      <div
        className="relative mx-auto mt-1 aspect-[1046/1504] min-w-[260px]"
        style={{ width: 'min(100%, calc((100svh - 112px) * 1046 / 1504))' }}
      >
        <span
          data-ring-slot="hero-greet"
          data-ring-kind="hero"
          data-face="right"
          data-size="150"
          className="pointer-events-none absolute left-[18%] top-[16%] z-20 h-0 w-0"
        />
        {/* Đúng khung rèm mở; mép ảnh ẩn phía sau cột, xà ngang và hoa hồng. */}
        <div className="absolute left-[22.94%] top-[7.85%] h-[59.64%] w-[58.32%] overflow-hidden bg-[#35130f]">
          <img
            src={ASSETS.couple}
            alt={`Ảnh cưới của ${groom} và ${bride}`}
            decoding="sync"
            className="absolute left-[-23.1%] top-[5.57%] h-auto w-[128.5%] max-w-none"
          />
        </div>
        <img
          src={ASSETS.arch}
          alt=""
          decoding="sync"
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </section>
  )
}
