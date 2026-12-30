import React, { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

const UNLOCK_EVENTS: (keyof WindowEventMap)[] = [
  'pointerdown',
  'touchstart',
  'click',
  'keydown',
  'wheel',
]

/** Nhạc nền xuyên suốt từ màn phong bì vào thiệp cưới; tự phát ngay khi mở trang, dự phòng mở khóa ở chạm đầu tiên. */
export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const userPausedRef = useRef(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    let disposed = false
    let unlockAttached = false

    audio.volume = 0.65
    audio.muted = false

    const removeUnlockListeners = () => {
      if (!unlockAttached) return
      unlockAttached = false
      for (const evt of UNLOCK_EVENTS) {
        window.removeEventListener(evt, onFirstInteraction, true)
      }
    }

    const attachUnlockListeners = () => {
      if (unlockAttached || disposed) return
      unlockAttached = true
      for (const evt of UNLOCK_EVENTS) {
        window.addEventListener(evt, onFirstInteraction, { capture: true, passive: true })
      }
    }

    const tryPlay = () => {
      if (disposed || userPausedRef.current || document.hidden) return
      audio.muted = false
      const promise = audio.play()
      if (promise !== undefined) {
        promise
          .then(() => {
            if (!disposed) removeUnlockListeners()
          })
          .catch(() => {
            if (!disposed && !userPausedRef.current) attachUnlockListeners()
          })
      }
    }

    const onFirstInteraction = (e: Event) => {
      if (disposed || userPausedRef.current) {
        removeUnlockListeners()
        return
      }
      const target = e.target as Node | null
      if (btnRef.current && target && btnRef.current.contains(target)) return
      tryPlay()
    }

    const onPlay = () => {
      setPlaying(true)
      removeUnlockListeners()
    }
    const onPause = () => setPlaying(false)
    const onCanPlay = () => {
      if (audio.paused && !userPausedRef.current && !document.hidden) {
        tryPlay()
      }
    }
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (!audio.paused) audio.pause()
      } else if (!userPausedRef.current) {
        tryPlay()
      }
    }

    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('canplay', onCanPlay)
    document.addEventListener('visibilitychange', onVisibilityChange)

    tryPlay()

    return () => {
      disposed = true
      removeUnlockListeners()
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('canplay', onCanPlay)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      audio.pause()
    }
  }, [])

  const handleToggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) {
      userPausedRef.current = true
      audio.pause()
    } else {
      userPausedRef.current = false
      audio.muted = false
      void audio.play().catch(() => {})
    }
  }

  return (
    <>
      <audio ref={audioRef} src="/audio/music.mp3" loop preload="auto" autoPlay playsInline />
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-pressed={playing}
        aria-label={playing ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
        title={playing ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
        className={`fixed bottom-4 left-4 z-40 grid h-10 w-10 cursor-pointer place-items-center rounded-full border shadow-[0_6px_18px_rgba(66,0,15,0.22)] backdrop-blur-sm transition-[background-color,color,border-color,transform] duration-200 ease-paper active:scale-[0.96] sm:left-[max(16px,calc(50%-202px))] ${
          playing
            ? 'border-rosegold/50 bg-wine text-cream hover:bg-label'
            : 'border-wine/35 bg-cream/92 text-wine hover:border-wine/60 hover:bg-cream'
        }`}
      >
        {playing ? (
          <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
      </button>
    </>
  )
}
