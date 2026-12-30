import React, { useMemo, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { Heart } from 'lucide-react'

import { ASSETS } from '../shared/wedding/assets'
import { getWeddingConfig, type StoryChapterConfig } from '../shared/wedding/config'
import { Hero } from '../shared/wedding/Hero'
import { AddToCalendar } from '../components/AddToCalendar'
import { AlbumGallery } from '../components/AlbumGallery'
import { CalendarLabel } from '../components/CalendarLabel'
import { Countdown } from '../components/Countdown'
import { GiftBox } from '../components/GiftBox'
import { GuestBook } from '../components/GuestBook'
import { Lightbox, type LightboxItem } from '../components/Lightbox'
import { Drift, Reveal } from '../components/Reveal'
import { RsvpDialog } from '../components/RsvpDialog'
import { SectionDivider } from '../components/SectionDivider'
import { RingJourney } from '../components/ring/RingJourney'

type Props = {
  state?: 'default' | 'gift-open'
  address?: string
  giftQr?: string
}

export default function InvitationScreen({
  state = 'default',
  address,
  giftQr,
}: Props = {}) {
  const cfg = useMemo(() => getWeddingConfig(), [])
  const paperRef = useRef<HTMLDivElement>(null)
  const [ringLanded, setRingLanded] = useState(false)
  const [rsvpOpen, setRsvpOpen] = useState(false)
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null)

  const venueAddress = address ?? cfg.party.addr ?? '28 Đường Bưu Điện, Bình Phú, Tây Phương, Hà Nội'
  const directions =
    cfg.party.map ||
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(venueAddress)}`
  const activeQr = giftQr ?? cfg.gift.qr
  const coupleLabel = `${cfg.groom} & ${cfg.bride}`
  const dayPadded = String(cfg.weddingDay).padStart(2, '0')
  const monthPadded = String(cfg.weddingMonth).padStart(2, '0')

  const storyLightboxItems: LightboxItem[] = useMemo(
    () => cfg.story.map((s) => ({ src: s.img, caption: `${s.eyebrow} · ${s.title}` })),
    [cfg.story]
  )
  const albumLightboxItems: LightboxItem[] = useMemo(
    () => cfg.album.map((p) => ({ src: p.src, caption: p.caption })),
    [cfg.album]
  )

  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen bg-night">
        <div ref={paperRef} className="paper relative mx-auto w-full max-w-[430px] overflow-x-clip">
          <Hero groom={cfg.groom} bride={cfg.bride} />

          {/* Our story */}
          <section className="px-8 pb-6 pt-4">
            <Reveal className="flex items-center justify-between gap-2">
              <h2 className={HEADING}>Our story</h2>
              <span
                data-ring-slot="story-intro"
                data-rot="-22"
                data-size="76"
                className="pointer-events-none relative mr-2 block h-14 w-14 shrink-0"
              />
            </Reveal>

            <StoryChapter
              chapter={cfg.story[0]}
              onOpenImage={() => setLightbox({ items: storyLightboxItems, index: 0 })}
            />

            <Thread heart slotName="story-1" rot={28} size={64} />

            <StoryChapter
              chapter={cfg.story[1]}
              right
              onOpenImage={() => setLightbox({ items: storyLightboxItems, index: 1 })}
            />

            <Thread back slotName="story-2" rot={-28} size={64} />

            <StoryChapter
              chapter={cfg.story[2]}
              proposalSlot
              onOpenImage={() => setLightbox({ items: storyLightboxItems, index: 2 })}
            />
          </section>

          {/* Quote */}
          <section className="relative pb-6 pt-2 text-center">
            <Drift
              from="left"
              src={ASSETS.blooms}
              className="pointer-events-none -ml-[6%] block w-[112%] max-w-none -scale-x-100"
            />
            <Reveal className="relative -mt-3 px-8">
              <blockquote>
                <p lang="en" className="text-balance text-[26px] italic leading-[1.28] text-wine">
                  {cfg.quote.en}
                </p>
                <p className="mx-auto mt-2.5 max-w-[290px] text-pretty text-[17px]">
                  {cfg.quote.vi}
                </p>
              </blockquote>
            </Reveal>
          </section>

          {/* Ceremony */}
          <section className="px-6 pb-6 pt-4 text-center">
            <SectionDivider className="mb-3" />
            <Reveal className="relative flex items-center justify-center">
              <h2 className={HEADING}>Thông tin lễ cưới</h2>
              <span
                data-ring-slot="ceremony"
                data-rot="22"
                data-size="60"
                className="pointer-events-none absolute -top-2 right-1 block h-10 w-10"
              />
            </Reveal>

            <Reveal className="mt-5 grid grid-cols-2 divide-x divide-wine/30">
              <Family
                side={cfg.famA.lbl}
                father={cfg.famA.father}
                mother={cfg.famA.mother}
                addr={cfg.famA.addr}
              />
              <Family
                side={cfg.famB.lbl}
                father={cfg.famB.father}
                mother={cfg.famB.mother}
                addr={cfg.famB.addr}
              />
            </Reveal>

            <Reveal className="mt-7">
              <p className="text-[23px] font-semibold text-wine">Trân trọng báo tin</p>
              <p className="mt-0.5">{cfg.report}</p>
              <p className="mt-4 whitespace-nowrap font-script text-[clamp(28px,9.8vw,42px)] leading-[1.28] text-wine">
                {cfg.fullGroom}
                <span className="block text-[32px] leading-none">&amp;</span>
                {cfg.fullBride}
              </p>
            </Reveal>

            <Reveal className="mt-6">
              <p>{cfg.ceremony.label}</p>
              <p className="text-[24px] font-semibold text-wine">{cfg.ceremony.place}</p>
              <p className="mt-3">
                {cfg.ceremony.time ? `Vào lúc ${cfg.ceremony.time} · ` : ''}
                {cfg.weddingWeekday}
              </p>
              <p className="mt-1 flex items-center justify-center gap-5 text-wine">
                <span className="text-[84px] leading-none tabular-nums">{dayPadded}</span>
                <span className="border-l border-wine/40 pl-5 text-left text-[24px] leading-[1.25]">
                  <span className="block">Tháng {cfg.weddingMonth}</span>
                  <span className="block">{cfg.weddingYear}</span>
                </span>
              </p>
              <p className="mt-2 italic">({cfg.ceremony.lunar})</p>
            </Reveal>
          </section>

          {/* Album */}
          <section className="px-4 pb-6 pt-4 text-center">
            <SectionDivider className="mb-3" />
            <Reveal className="relative mb-5 flex items-center justify-center">
              <h2 className={HEADING}>Album ảnh</h2>
              <span
                data-ring-slot="album"
                data-rot="-24"
                data-size="62"
                className="pointer-events-none absolute -top-1 left-6 block h-10 w-10"
              />
            </Reveal>
            <Reveal>
              <AlbumGallery
                photos={cfg.album}
                paused={lightbox !== null}
                onSelect={(index) => setLightbox({ items: albumLightboxItems, index })}
              />
            </Reveal>
          </section>

          {/* Reception: date, calendar, countdown, RSVP */}
          <section className="pb-6 pt-2 text-center">
            <Drift
              from="right"
              src={ASSETS.blooms}
              className="pointer-events-none -mb-4 -ml-[6%] block w-[112%] max-w-none"
            />
            <Reveal className="mt-2">
              <h2 className={`${HEADING} px-4`}>Thông tin tiệc cưới</h2>
            </Reveal>
            <Reveal className="mt-4">
              <CalendarLabel
                day={cfg.weddingDay}
                month={cfg.weddingMonth}
                year={cfg.weddingYear}
                weekdayLabel={cfg.weddingWeekday}
                lunar={cfg.party.lunar}
                landed={ringLanded}
              />
            </Reveal>
            <Reveal className="mt-6 px-7">
              <h3 className="text-[22px] font-semibold text-wine">Cùng đếm ngược tới ngày vui</h3>
              <Countdown targetIso={cfg.countdownTargetIso} />
              <div className="flex flex-col items-center gap-3">
                <AddToCalendar
                  title={`Lễ cưới ${coupleLabel}`}
                  dateIso={cfg.party.date}
                  time={cfg.party.time || cfg.ceremony.time || '12:00'}
                  address={venueAddress}
                />
                <button
                  type="button"
                  onClick={() => setRsvpOpen(true)}
                  className={BUTTON_OUTLINE}
                >
                  Xác nhận tham dự
                </button>
              </div>
            </Reveal>
          </section>

          {/* Venue */}
          <section className="relative px-8 pb-5 pt-5">
            <SectionDivider className="mb-3" />
            <Drift
              from="right"
              src={ASSETS.lace}
              className="pointer-events-none absolute right-0 top-0 w-[34%] -translate-y-[22%]"
            />
            <Reveal className="relative">
              <div>
                <p>Tiệc cưới sẽ tổ chức tại</p>
                <h2 className={`${HEADING} mt-0.5`}>{cfg.party.place}</h2>
              </div>
              <p className="mb-4 mt-2 max-w-[270px] text-balance text-[19px]">{venueAddress}</p>
              <a href={directions} target="_blank" rel="noreferrer" className={BUTTON}>
                Chỉ đường
              </a>
            </Reveal>
          </section>

          {/* Guest book */}
          <section className="px-8 pb-5 pt-4">
            <SectionDivider className="mb-3" />
            <Reveal>
              <h2 className={HEADING}>Sổ lưu bút</h2>
            </Reveal>
            <Reveal>
              <GuestBook buttonClass={BUTTON} sheetUrl={cfg.sheetUrl} />
            </Reveal>
          </section>

          {/* Gift box and thanks */}
          <section className="px-8 pt-4 text-center">
            <SectionDivider className="mb-3" />
            <Reveal>
              <h2 className={HEADING}>Hộp quà mừng</h2>
            </Reveal>
            <GiftBox
              key={state}
              startOpen={state === 'gift-open'}
              qr={activeQr}
              bankLines={cfg.gift.bankLines}
              coupleLabel={coupleLabel}
            />
            <Reveal className="mt-8">
              <p className="text-balance text-[22px] italic leading-[1.35] text-wine">
                {cfg.thanks}
              </p>
              <p className="mt-5 text-wine">
                <span className="block whitespace-nowrap font-script text-[clamp(24px,8.2vw,36px)] leading-[1.3]">
                  {coupleLabel}
                </span>
                <span className="text-[19px] tabular-nums">
                  {dayPadded}.{monthPadded}.{cfg.weddingYear}
                </span>
              </p>
            </Reveal>
            <div className="pointer-events-none -mx-8 mt-4 overflow-hidden">
              <Drift from="left" src={ASSETS.roses} className="-mb-4 ml-[-9%] w-[82%] max-w-none" />
            </div>
          </section>

          <RingJourney containerRef={paperRef} onLanded={setRingLanded} />
        </div>

        <RsvpDialog
          open={rsvpOpen}
          sheetUrl={cfg.sheetUrl}
          defaultName={cfg.guestName}
          onClose={() => setRsvpOpen(false)}
        />

        <Lightbox
          images={lightbox?.items ?? []}
          index={lightbox?.index ?? null}
          onChange={(nextIndex) =>
            setLightbox((prev) => (prev ? { ...prev, index: nextIndex } : null))
          }
          onClose={() => setLightbox(null)}
        />
      </main>
    </MotionConfig>
  )
}

const HEADING = 'font-script text-[44px] font-normal leading-[1.22] text-wine'

const BUTTON =
  'inline-flex min-h-12 cursor-pointer items-center justify-center whitespace-nowrap bg-wine px-9 text-[18px] font-semibold text-cream transition-[background-color,transform] duration-150 ease-paper hover:bg-label focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-wine active:scale-[0.97]'

const BUTTON_OUTLINE =
  'inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap border border-wine/60 bg-cream/65 px-8 text-[17px] font-semibold text-wine transition-[background-color,color,transform] duration-150 ease-paper hover:bg-wine hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-wine active:scale-[0.97]'

function StoryChapter({
  chapter,
  right,
  proposalSlot,
  onOpenImage,
}: {
  chapter: StoryChapterConfig
  right?: boolean
  proposalSlot?: boolean
  onOpenImage: () => void
}) {
  return (
    <Reveal className={`mt-4 ${right ? 'text-right' : ''}`}>
      <article>
        {proposalSlot ? (
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[26px] font-semibold leading-tight text-wine">
                {chapter.eyebrow}
              </h3>
              <p className="mt-0.5 text-[19px] italic text-wine">{chapter.title}</p>
            </div>
            <span
              data-ring-slot="story-proposal"
              data-rot="-16"
              data-size="90"
              className="pointer-events-none mr-1 block h-20 w-20 shrink-0"
            />
          </div>
        ) : (
          <div className={`max-w-[290px] ${right ? 'ml-auto' : ''}`}>
            <h3 className="text-[26px] font-semibold leading-tight text-wine">
              {chapter.eyebrow}
            </h3>
            <p className="mt-0.5 text-[19px] italic text-wine">{chapter.title}</p>
          </div>
        )}
        <p className={`mt-2 max-w-[300px] text-pretty ${right ? 'ml-auto' : ''}`}>
          {chapter.text}
        </p>

        <figure className={`mt-3 w-[74%] ${right ? 'ml-auto mr-1' : 'ml-1'}`}>
          <button
            type="button"
            onClick={onOpenImage}
            aria-label={`Phóng to ảnh ${chapter.title}`}
            className={`block w-full cursor-pointer border border-wine/20 bg-cream p-1.5 pb-4 shadow-[0_8px_20px_rgba(66,0,15,0.2)] transition-transform duration-300 hover:scale-[1.015] ${chapter.tilt}`}
          >
            <div className={`w-full overflow-hidden bg-night/5 ${chapter.aspect}`}>
              <img
                src={chapter.img}
                alt={`${chapter.eyebrow} - ${chapter.title}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </button>
        </figure>
      </article>
    </Reveal>
  )
}

/** Đường cong nối các chương câu chuyện, kèm điểm nhẫn bay nhỏ ở khoảng mở. */
function Thread({
  back,
  heart,
  slotName,
  rot,
  size,
}: {
  back?: boolean
  heart?: boolean
  slotName?: string
  rot?: number
  size?: number
}) {
  return (
    <div aria-hidden className="relative mt-2 h-12 text-wine">
      <div className={`h-full w-full ${back ? '-scale-x-100' : ''}`}>
        {heart && <Heart className="absolute left-0 top-0 h-3.5 w-3.5 fill-current" />}
        <svg
          viewBox="0 0 300 50"
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
        >
          <path
            d="M8 10 C 12 42, 268 10, 290 46"
            fill="none"
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      {slotName && (
        <span
          data-ring-slot={slotName}
          data-rot={rot ?? 0}
          data-size={size ?? 64}
          className={`pointer-events-none absolute top-1/2 block h-0 w-0 -translate-y-1/2 ${
            back ? 'right-[20%]' : 'left-[22%]'
          }`}
        />
      )}
    </div>
  )
}

function Family({
  side,
  father,
  mother,
  addr,
}: {
  side: string
  father: string
  mother: string
  addr: string
}) {
  return (
    <div className="px-2">
      <h3 className="text-[24px] font-semibold text-wine">{side}</h3>
      <p className="mt-1 italic">Ông Bà</p>
      <p className="mt-0.5 text-[18px] font-semibold leading-[1.35]">
        {father}
        <span className="block font-medium">&amp;</span>
        {mother}
      </p>
      <p className="mx-auto mt-2 max-w-[150px] text-balance text-[16px] leading-snug">{addr}</p>
    </div>
  )
}
