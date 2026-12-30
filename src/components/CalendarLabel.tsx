import React from 'react'

import { ASSETS } from '../shared/wedding/assets'

const COL_START_CLASSES = [
  'col-start-1',
  'col-start-2',
  'col-start-3',
  'col-start-4',
  'col-start-5',
  'col-start-6',
  'col-start-7',
]

/** Lịch tháng cưới bên trong khung nhãn đỏ rượu. Nhẫn đậu đồng tâm vào ô ngày cưới (`data-ring-slot="calendar-day"`). */
export function CalendarLabel({
  day = 17,
  month = 1,
  year = 2027,
  weekdayLabel = 'Chủ nhật',
  lunar = 'Tức ngày 10 tháng 12 năm Bính Ngọ',
  landed,
}: {
  day?: number
  month?: number
  year?: number
  weekdayLabel?: string
  lunar?: string
  landed: boolean
}) {
  const firstOfMonth = new Date(year, month - 1, 1)
  const leadIndex = (firstOfMonth.getDay() + 6) % 7 // Monday = 0 .. Sunday = 6
  const daysInMonth = new Date(year, month, 0).getDate()

  return (
    <div data-ring-label className="relative mx-auto aspect-[1016/1547] w-[max(88%,312px)]">
      <img src={ASSETS.calendarLabel} alt="" className="absolute inset-0 h-full w-full" />
      <span
        data-ring-slot="calendar-perch"
        data-ring-kind="perch"
        data-face="left"
        data-size="140"
        className="pointer-events-none absolute right-[14%] top-[5%] z-20 h-0 w-0"
      />
      <div className="absolute inset-x-[12%] inset-y-[9%] flex flex-col justify-center text-cream">
        <p className="text-[20px] leading-tight">{weekdayLabel}</p>
        <p className="whitespace-nowrap font-script text-[37px] leading-[1.35] text-rosegold">
          {day} Tháng {month} {year}
        </p>
        <p className="whitespace-nowrap text-[16px] italic">({lunar})</p>

        <p className="mt-4 border-t border-rosegold/40 pt-3.5 text-[20px] font-semibold leading-tight">
          Tháng {month} · {year}
        </p>
        <div className="mt-2 grid grid-cols-7 gap-y-1 text-[17px] tabular-nums">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
            <span key={w} className="grid h-8 place-items-center text-[15px] text-rosegold">
              {w}
            </span>
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
            const isWeddingDay = d === day
            return (
              <span
                key={d}
                className={`relative grid h-9 place-items-center transition-opacity duration-300 ease-paper ${
                  d === 1 ? COL_START_CLASSES[leadIndex] : ''
                } ${isWeddingDay ? 'z-10' : landed ? 'opacity-45' : ''}`}
              >
                {isWeddingDay && (
                  <>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-1/2 top-1/2 h-[28px] w-[28px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background-color,box-shadow,transform,opacity] duration-300 ease-paper ${
                        landed
                          ? 'animate-day-glow scale-100 bg-cream opacity-100 ring-1 ring-rosegold/80'
                          : 'scale-95 bg-rosegold/15 opacity-100 ring-1 ring-rosegold/60'
                      }`}
                    />
                    <span className="sr-only">Ngày cưới</span>
                    <span
                      data-ring-slot="calendar-day"
                      data-ring-kind="day"
                      data-rot="0"
                      className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0"
                    />
                  </>
                )}
                <span
                  className={`relative z-10 transition-colors duration-300 ${
                    isWeddingDay && landed ? 'font-bold text-wine' : isWeddingDay ? 'font-semibold text-cream' : ''
                  }`}
                >
                  {d}
                </span>
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
