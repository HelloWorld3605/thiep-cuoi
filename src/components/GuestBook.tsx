import React, { useEffect, useState } from 'react'

type Wish = { id: number; name: string; text: string; time?: string }

const PER_PAGE = 5

export function GuestBook({
  buttonClass,
  sheetUrl,
}: {
  buttonClass: string
  sheetUrl?: string
}) {
  const [wishes, setWishes] = useState<Wish[]>(load)
  const [page, setPage] = useState(0)
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!sheetUrl) return
    let active = true
    fetch(`${sheetUrl}?type=wish`)
      .then((r) => r.json())
      .then((rows: { name?: string; msg?: string; time?: string }[]) => {
        if (!active || !Array.isArray(rows)) return
        const mapped = rows
          .filter((r) => r?.name && r?.msg)
          .map((r, i) => ({
            id: i + 1,
            name: String(r.name),
            text: String(r.msg),
            time: r.time ? String(r.time) : undefined,
          }))
          .sort((a, b) => new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime())
        setWishes(mapped)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [sheetUrl])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !text.trim()) return
    const nowIso = new Date().toISOString()
    const item: Wish = {
      id: Date.now(),
      name: name.trim(),
      text: text.trim(),
      time: nowIso,
    }
    const next = [item, ...wishes]
    setWishes(next)
    setPage(0)
    if (!sheetUrl) save(next)
    else {
      try {
        await fetch(sheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          body: JSON.stringify({ type: 'wish', name: item.name, msg: item.text, time: nowIso }),
        })
      } catch {
        // Lưu tạm trên giao diện nếu lỗi mạng
      }
    }
    setName('')
    setText('')
    setSent(true)
  }

  const totalPages = Math.ceil(wishes.length / PER_PAGE)
  const visible = wishes.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE)

  return (
    <div className="relative">
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block">
          <span className="font-semibold text-wine">Tên của bạn</span>
          <input
            required
            maxLength={60}
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setSent(false)
            }}
            className={FIELD}
          />
        </label>
        <label className="block">
          <span className="font-semibold text-wine">Lời chúc</span>
          <textarea
            required
            rows={3}
            maxLength={500}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setSent(false)
            }}
            className={`${FIELD} resize-none`}
          />
        </label>
        <button type="submit" className={buttonClass}>
          Gửi lời chúc
        </button>
        {sent && (
          <p role="status" className="pt-1 italic text-wine">
            Cảm ơn lời chúc của bạn!
          </p>
        )}
      </form>

      {wishes.length > 0 && (
        <div className="mt-5">
          <ul className="divide-y divide-wine/25 border-t border-wine/25">
            {visible.map((wish) => (
              <li key={wish.id} className="py-3.5">
                <p className="whitespace-pre-line break-words">{wish.text}</p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="break-words font-semibold text-wine">{wish.name}</p>
                  {wish.time && (
                    <time className="text-[13px] italic text-ink/60">
                      {new Date(wish.time).toLocaleString('vi-VN')}
                    </time>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <div className="mt-3 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPage(i)}
                  aria-current={i === page ? 'page' : undefined}
                  className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full border text-[13px] font-semibold transition-colors ${
                    i === page
                      ? 'border-wine bg-wine text-cream'
                      : 'border-wine/30 text-wine hover:bg-wine/10'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const FIELD =
  'mt-1 block w-full rounded-none border-b border-wine/60 bg-cream/70 px-3 py-2 text-[18px] text-ink outline-none transition-colors duration-150 focus:border-wine focus:bg-cream focus:ring-1 focus:ring-wine'

const KEY = 'nam-cuong-minh-hue-wishes'

function load(): Wish[] {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function save(wishes: Wish[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(wishes))
  } catch {
    // Private browsing: the wish still shows until the page closes.
  }
}
