import React, { useState } from 'react'

/** Tạo sự kiện Google Calendar hoặc file .ics đúng ngày/giờ cho cả hai thiệp. */
export function AddToCalendar({
  title = 'Lễ cưới Nam Cường & Minh Huệ',
  dateIso = '2027-01-17',
  time = '12:00',
  address,
}: {
  title?: string
  dateIso?: string
  time?: string
  address: string
}) {
  const [open, setOpen] = useState(false)
  const { startUtc, endUtc, uid } = buildEventRange(dateIso, time)

  const google = `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startUtc}/${endUtc}`,
    location: address,
  })}`

  const download = () => {
    const file = new Blob([ics(title, startUtc, endUtc, address, uid)], {
      type: 'text/calendar;charset=utf-8',
    })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `le-cuoi-${dateIso}.ics`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-12 cursor-pointer items-center justify-center whitespace-nowrap bg-wine px-9 text-[18px] font-semibold text-cream transition-[background-color,transform] duration-150 ease-paper hover:bg-label focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-wine active:scale-[0.97]"
      >
        Thêm vào lịch
      </button>
      {open && (
        <div className="mt-2 flex justify-center gap-6">
          <a href={google} target="_blank" rel="noreferrer" className={CHOICE}>
            Google
          </a>
          <button type="button" onClick={download} className={CHOICE}>
            Apple, Outlook
          </button>
        </div>
      )}
    </div>
  )
}

const CHOICE =
  'inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap font-semibold text-wine underline decoration-wine/40 underline-offset-4 hover:decoration-wine'

function toUtcStamp(d: Date): string {
  const z = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}${z(d.getUTCMonth() + 1)}${z(d.getUTCDate())}T${z(d.getUTCHours())}${z(d.getUTCMinutes())}00Z`
}

function buildEventRange(dateIso: string, time: string) {
  const [hh, mm] = (time || '12:00').split(':').map((v) => v.padStart(2, '0'))
  const start = new Date(`${dateIso}T${hh || '12'}:${mm || '00'}:00+07:00`)
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000)
  return {
    startUtc: toUtcStamp(start),
    endUtc: toUtcStamp(end),
    uid: `wedding-${dateIso.replace(/-/g, '')}@namcuong-minhhue`,
  }
}

function ics(title: string, start: string, end: string, address: string, uid: string) {
  const escaped = address.replace(/([,;\\])/g, '\\$1')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nam Cuong Minh Hue//Wedding//VI',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${title}`,
    `LOCATION:${escaped}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
