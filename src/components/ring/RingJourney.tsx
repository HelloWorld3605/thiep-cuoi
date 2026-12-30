import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

import { buildRing, studioEnvironment } from './ring-model'
import { preloadLandedRingImage, preloadRobinModel } from './robin-cache'

/**
 * Chú chim 3D Eurasian Robin (Three.js + GLTFLoader từ /models/robin.glb) ngậm chiếc nhẫn 3D Evermore
 * tại chính xác mặt trên mỏ dưới `Head.Lowerpeck_0376` (marker cục bộ `(0, 0.0185, 0.0024)`).
 * - Cuộn mượt liên tục bám theo `scrollY` qua các điểm đậu mép vật lý (hoa vòm Hero, mép trên khung
 *   polaroid 3 chương chuyện, thanh SectionDivider lễ cưới/album, và vai lịch sau khi đặt nhẫn).
 * - Đặt `beakRingPivot` trực tiếp trong `scene` (không gian thế giới) và bám theo `beakTipMarker.getWorldPosition()`
 *   sau mỗi `mixer.update(dt)` nên vòng đai luôn kẹp khít giữa 2 mỏ, còn nhẫn rủ thẳng đứng tự nhiên theo trọng lực.
 * - Mở rộng khung camera (`STAGE_SIZE = 320`, `BASE_CAM_Z = 3.55`, `zoomK = 1 + flyBlend * 0.55`) + kẹp lề ngang
 *   trong `.paper` để cánh và đuôi chim KHÔNG BAO GIỜ bị cắt.
 */
const STAGE_SIZE = 320
const BASE_CAM_Z = 3.55
const RING_BASE = 180
const IMG_W = 640
const IMG_H = 798
const IMG_ASPECT = IMG_W / IMG_H
/** Đường kính ngoài đai nhẫn / chiều cao ảnh (đo trực tiếp từ 00.webp: 571/798). */
const OUTER_BAND_RATIO = 0.7155
/** Tâm lỗ tròn của đai nhẫn trong canvas vuông RING_BASE x RING_BASE (x=51.0%, y=60.59%). */
const BAND_OFFSET_X = (0.51 - 0.5) * IMG_ASPECT
const BAND_OFFSET_Y = 0.6059 - 0.5

const ENTER_DURATION = 850
const APPROACH_DURATION = 550
const PLACE_DURATION = 600
const PLACE_RELEASE_AT = 350
const HOP_DURATION = 800
const WAVE_CYCLE = 4.8
const WAVE_ACTIVE = 2.2
const FOOT_LIFT_RATIO = 0.285

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (diff < -Math.PI) diff += Math.PI * 2
  return a + diff * t
}

interface SlotMetric {
  id: string
  kind: 'hero' | 'story' | 'day' | 'perch'
  face: 'left' | 'right'
  x: number
  y: number
  size: number
  T: number
}

const yawOf = (s: SlotMetric) =>
  s.kind === 'hero'
    ? (38 * Math.PI) / 180
    : s.face === 'right'
      ? (56 * Math.PI) / 180
      : (-56 * Math.PI) / 180

export function RingJourney({
  containerRef,
  onLanded,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>
  onLanded: (landed: boolean) => void
}) {
  const birdBoxRef = useRef<HTMLDivElement>(null)
  const birdCanvasRef = useRef<HTMLCanvasElement>(null)
  const landedBoxRef = useRef<HTMLDivElement>(null)
  const landedCanvasRef = useRef<HTMLCanvasElement>(null)
  const onLandedRef = useRef(onLanded)
  onLandedRef.current = onLanded

  useEffect(() => {
    const container = containerRef.current
    const birdBox = birdBoxRef.current
    const birdCanvas = birdCanvasRef.current
    const landedBox = landedBoxRef.current
    const landedCanvas = landedCanvasRef.current
    if (!container || !birdBox || !birdCanvas || !landedBox || !landedCanvas) return

    let destroyed = false
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    /* ---------- Lớp B: Chiếc nhẫn sắc nét đậu cố định trên ngày 17 ---------- */
    const lCtx = landedCanvas.getContext('2d')
    const lDpr = Math.min(window.devicePixelRatio || 1, 2.5)
    const lR = Math.round(RING_BASE * lDpr)
    landedCanvas.width = lR
    landedCanvas.height = lR
    const lDrawH = lR
    const lDrawW = lR * IMG_ASPECT
    const lDrawX = (lR - lDrawW) / 2

    void preloadLandedRingImage()
      .then((ringImg) => {
        if (destroyed || !lCtx) return
        lCtx.clearRect(0, 0, lR, lR)
        lCtx.drawImage(ringImg, lDrawX, 0, lDrawW, lDrawH)
        if (still) placeLandedRing()
      })
      .catch(() => {})

    const measureSlots = (): {
      route: SlotMetric[]
      daySlot: SlotMetric | null
      perchSlot: SlotMetric | null
      paperW: number
    } => {
      const paperRect = container.getBoundingClientRect()
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      const viewH = window.innerHeight
      const els = Array.from(container.querySelectorAll<HTMLElement>('[data-ring-slot]'))

      const route: SlotMetric[] = []
      let daySlot: SlotMetric | null = null
      let perchSlot: SlotMetric | null = null

      for (const el of els) {
        const r = el.getBoundingClientRect()
        const rawKind = el.dataset.ringKind
        const kind: SlotMetric['kind'] =
          rawKind === 'hero'
            ? 'hero'
            : rawKind === 'day'
              ? 'day'
              : rawKind === 'perch'
                ? 'perch'
                : 'story'
        const face: 'left' | 'right' = el.dataset.face === 'right' ? 'right' : 'left'
        const size = Number(el.dataset.size) || (kind === 'perch' ? 140 : 162)
        const anchorFoot = el.dataset.anchor === 'foot'
        const footLift = anchorFoot ? size * FOOT_LIFT_RATIO : 0
        const cx = r.left - paperRect.left + r.width / 2
        const cy = r.top - paperRect.top + r.height / 2 - footLift
        const docY = r.top + window.scrollY + r.height / 2
        const rawT =
          kind === 'hero'
            ? 0
            : kind === 'day'
              ? clamp(docY - viewH * 0.76, 0, maxScroll)
              : clamp(docY - viewH * 0.42, 0, maxScroll)

        const metric: SlotMetric = {
          id: el.dataset.ringSlot || '',
          kind,
          face,
          x: cx,
          y: cy,
          size,
          T: rawT,
        }

        if (kind === 'perch') {
          perchSlot = metric
        } else {
          if (kind === 'day') daySlot = metric
          route.push(metric)
        }
      }

      for (let i = 1; i < route.length; i++) {
        if (route[i].T < route[i - 1].T + 60) {
          route[i].T = Math.min(maxScroll, route[i - 1].T + 60)
        }
      }
      if (daySlot) {
        const idx = route.findIndex((s) => s.kind === 'day')
        if (idx !== -1) daySlot = route[idx]
      }

      return { route, daySlot, perchSlot, paperW: paperRect.width }
    }

    const placeLandedRing = () => {
      const { daySlot } = measureSlots()
      if (!daySlot) return
      const dayEl = container.querySelector<HTMLElement>('[data-ring-slot="calendar-day"]')
      const cell = dayEl?.parentElement
      const cr = cell ? cell.getBoundingClientRect() : { width: 38, height: 36 }
      const targetOuter = Math.min(cr.width * 0.94, cr.height * 1.04, 37.5)
      const s = targetOuter / OUTER_BAND_RATIO
      const x = daySlot.x - BAND_OFFSET_X * s
      const y = daySlot.y - BAND_OFFSET_Y * s
      landedBox.style.transform = `translate3d(${(x - RING_BASE / 2).toFixed(2)}px, ${(y - RING_BASE / 2).toFixed(2)}px, 0) scale(${(s / RING_BASE).toFixed(4)})`
    }

    /* ---------- Lớp A: Chú chim 3D Eurasian Robin + nhẫn 3D Evermore ---------- */
    let renderer: THREE.WebGLRenderer | null = null
    let scene: THREE.Scene | null = null
    let envTex: THREE.Texture | null = null
    let camera: THREE.PerspectiveCamera | null = null
    let birdContainer: THREE.Group | null = null
    let mountedModel: THREE.Group | null = null
    let mixer: THREE.AnimationMixer | null = null
    let actions: {
      idle?: THREE.AnimationAction
      fly?: THREE.AnimationAction
      land?: THREE.AnimationAction
      wave?: THREE.AnimationAction
    } = {}
    let currentAction: THREE.AnimationAction | null = null
    let currentActionName: 'idle' | 'fly' | 'land' | null = null
    let beakRingPivot: THREE.Group | null = null
    let beakTipMarker: THREE.Object3D | null = null
    let birdLoaded = false
    let waveStartAt = 0
    let landTimer: number | null = null
    let enterPending = !still && window.scrollY < 30
    let enterStart = 0

    const setAction = (name: 'idle' | 'fly' | 'land', fade = 0.25, speed = 1) => {
      const next = actions[name]
      if (!next) return
      next.timeScale = speed
      if (currentActionName === name) return
      currentActionName = name
      next.reset()
      if (name === 'land') {
        next.setLoop(THREE.LoopOnce, 1)
        next.clampWhenFinished = true
      } else {
        next.setLoop(THREE.LoopRepeat, Infinity)
      }
      next.play()
      if (currentAction) currentAction.crossFadeTo(next, fade, false)
      currentAction = next
    }

    const scheduleIdleAfterLand = (delayMs = 550) => {
      if (landTimer !== null) window.clearTimeout(landTimer)
      setAction('land', 0.18, 1.15)
      landTimer = window.setTimeout(() => {
        landTimer = null
        if (!destroyed) setAction('idle', 0.35, 1)
      }, delayMs)
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: birdCanvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
      renderer.setClearColor(0x000000, 0)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(STAGE_SIZE, STAGE_SIZE, false)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.08

      scene = new THREE.Scene()
      envTex = studioEnvironment(renderer)
      scene.environment = envTex

      camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30)
      camera.position.set(0, 0.05, BASE_CAM_Z)
      camera.lookAt(0, 0, 0)

      const hemi = new THREE.HemisphereLight(0xfffaf2, 0x7d4c55, 1.15)
      scene.add(hemi)
      const key = new THREE.DirectionalLight(0xfff6ea, 2.2)
      key.position.set(2.6, 4.2, 3.8)
      scene.add(key)
      const rim = new THREE.DirectionalLight(0xffe1d1, 1.0)
      rim.position.set(-2.8, 2.4, -2.6)
      scene.add(rim)

      birdContainer = new THREE.Group()
      scene.add(birdContainer)

      const activeRenderer = renderer
      void preloadRobinModel()
        .then(({ model, animations, beakTipMarker: marker }) => {
          if (destroyed || !birdContainer || !scene) return
          model.removeFromParent()
          mountedModel = model
          birdContainer.add(model)
          beakTipMarker = marker

          if (beakTipMarker) {
            const { ring, metalMat, gemMat } = buildRing({
              metal: '#b8c0cc',
              renderer: activeRenderer,
            })
            metalMat.metalness = 1
            metalMat.roughness = 0.12
            metalMat.envMapIntensity = 1.65
            gemMat.envMapIntensity = 2.6
            // Mặt trong đỉnh vòng đai tì trực tiếp lên mặt trên mỏ dưới (đúng giữa 2 mỏ), kim cương rủ xuống dưới
            ring.rotation.set(0, 0, Math.PI)
            ring.position.set(0, -1.07, 0)
            ring.traverse((o) => {
              if ((o as THREE.Mesh).isMesh) o.renderOrder = 2
            })
            beakRingPivot = new THREE.Group()
            beakRingPivot.rotation.order = 'YXZ'
            beakRingPivot.scale.setScalar(0.155)
            beakRingPivot.add(ring)
            scene.add(beakRingPivot)
          }

          // Khởi tạo AnimationMixer + tách riêng track cánh phải (`wing.*.R.*`) để vẫy chào như vẫy tay
          mixer = new THREE.AnimationMixer(model)
          let flyClipRef: THREE.AnimationClip | null = null
          for (const clip of animations) {
            if (clip.name === 'Bird|land_idle_A1') actions.idle = mixer.clipAction(clip)
            else if (clip.name === 'Bird|air_fly_A0') {
              flyClipRef = clip
              actions.fly = mixer.clipAction(clip)
            } else if (clip.name === 'Bird|land_fly_end_A') actions.land = mixer.clipAction(clip)
          }
          if (flyClipRef) {
            const rightWingTracks = flyClipRef.tracks.filter(
              (tr) => tr.name.startsWith('wing') && tr.name.includes('.R.')
            )
            if (rightWingTracks.length > 0) {
              const waveClip = new THREE.AnimationClip(
                'wing_wave_R',
                flyClipRef.duration,
                rightWingTracks
              )
              const waveAct = mixer.clipAction(waveClip)
              waveAct.setLoop(THREE.LoopRepeat, Infinity)
              waveAct.timeScale = 0.68
              waveAct.setEffectiveWeight(0)
              waveAct.play()
              actions.wave = waveAct
            }
          }

          birdLoaded = true
          if (enterPending && window.scrollY < 30) {
            enterStart = performance.now()
            waveStartAt = enterStart + ENTER_DURATION + 250
            setAction('fly', 0.05, 1.18)
          } else {
            enterPending = false
            waveStartAt = performance.now() + 300
            setAction('idle', 0.1, 1)
          }
          birdBox.style.opacity = '1'

          if (still) {
            if (beakRingPivot) beakRingPivot.visible = false
            const { perchSlot } = measureSlots()
            if (perchSlot && birdContainer) {
              birdContainer.rotation.set(0.02, (-52 * Math.PI) / 180, 0)
              birdBox.style.transform = `translate3d(${(perchSlot.x - STAGE_SIZE / 2).toFixed(2)}px, ${(perchSlot.y - STAGE_SIZE / 2).toFixed(2)}px, 0) scale(${(perchSlot.size / STAGE_SIZE).toFixed(4)})`
            }
            if (mixer) mixer.update(0.016)
            if (renderer && scene && camera) renderer.render(scene, camera)
          }
        })
        .catch((err) => {
          console.error('Không tải được /models/robin.glb:', err)
        })
    } catch (err) {
      console.error('Không khởi tạo được WebGL cho chim 3D:', err)
    }

    if (still) {
      placeLandedRing()
      landedBox.style.opacity = '1'
      onLandedRef.current(true)
      const onResize = () => {
        placeLandedRing()
        const { perchSlot } = measureSlots()
        if (perchSlot) {
          birdBox.style.transform = `translate3d(${(perchSlot.x - STAGE_SIZE / 2).toFixed(2)}px, ${(perchSlot.y - STAGE_SIZE / 2).toFixed(2)}px, 0) scale(${(perchSlot.size / STAGE_SIZE).toFixed(4)})`
        }
      }
      window.addEventListener('resize', onResize)
      return () => {
        destroyed = true
        if (landTimer !== null) window.clearTimeout(landTimer)
        window.removeEventListener('resize', onResize)
        envTex?.dispose()
        renderer?.dispose()
      }
    }

    /* ---------- Vòng lặp cuộn bám mượt, chào vẫy cánh, 3 nhịp đặt nhẫn lên ngày 17 & đậu yên ---------- */
    let raf = 0
    let lastNow = performance.now()
    let smoothScroll = window.scrollY
    let phase: 'enter' | 'follow' | 'approach' | 'place' | 'hop' | 'perched' =
      window.scrollY < 30 ? 'enter' : 'follow'
    let phaseStart = 0
    let phaseFrom = { x: 0, y: 0, size: 162 }
    let ringReleased = false
    let prevBirdX = 0
    let prevBirdY = 0
    let birdPosInited = false
    let currentYaw = (38 * Math.PI) / 180
    let currentPitch = 0
    let currentBank = 0
    let flyBlend = 0
    let waveBlend = 0
    let flyHold = 0
    let wasFlying = false
    let lastShadowBlend = -1
    let ringSway = 0
    const tmpBeakPos = new THREE.Vector3()

    const tick = (now: number) => {
      if (destroyed) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      const targetScroll = window.scrollY
      smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-dt * 9))
      if (Math.abs(targetScroll - smoothScroll) < 0.25) smoothScroll = targetScroll

      const { route, daySlot, perchSlot, paperW } = measureSlots()
      if (!route.length) return

      const dayT = daySlot?.T ?? Infinity

      // Nếu đang ở pha bay vào chào khách mà người dùng cuộn luôn -> chuyển mượt sang follow
      if (phase === 'enter' && smoothScroll >= 30) {
        phase = 'follow'
        enterPending = false
      }

      // Kích hoạt 3 nhịp đặt nhẫn khi tới lịch tháng 1/2027 (approach -> place -> hop -> perched)
      if (phase === 'follow' && daySlot && smoothScroll >= dayT) {
        phase = 'approach'
        phaseStart = now
        ringReleased = false
        phaseFrom = {
          x: birdPosInited ? prevBirdX : daySlot.x - 60,
          y: birdPosInited ? prevBirdY : daySlot.y - 60,
          size: 158,
        }
      } else if (phase !== 'follow' && phase !== 'enter' && daySlot && smoothScroll < dayT - 55) {
        phase = 'follow'
        ringReleased = false
        if (landTimer !== null) {
          window.clearTimeout(landTimer)
          landTimer = null
        }
        if (beakRingPivot) beakRingPivot.visible = true
        landedBox.style.opacity = '0'
        onLandedRef.current(false)
      }

      if (ringReleased) {
        placeLandedRing()
      }

      let bx = route[0].x
      let by = route[0].y
      let bSize = route[0].size
      let targetYaw = yawOf(route[0])
      let forcedPitch: number | null = null
      let forceFly = false
      let scrollTravelSpeed = 0

      if (phase === 'enter') {
        const heroSlot = route[0]
        const p = birdLoaded ? clamp((now - enterStart) / ENTER_DURATION, 0, 1) : 0
        const ep = easeOutCubic(p)
        const arcY = Math.sin(Math.PI * p) * 26
        bx = lerp(-24, heroSlot.x, ep)
        by = lerp(heroSlot.y - 34, heroSlot.y, ep) - arcY
        bSize = lerp(heroSlot.size * 0.94, heroSlot.size, ep)
        targetYaw = lerp((60 * Math.PI) / 180, (38 * Math.PI) / 180, ep)
        forcedPitch = lerp(0.14, 0.02, ep)
        forceFly = birdLoaded && p < 0.92
        if (birdLoaded && p >= 1) {
          phase = 'follow'
          enterPending = false
          waveStartAt = now + 250
          scheduleIdleAfterLand(380)
        }
      } else if (phase === 'approach' && daySlot) {
        // Nhịp 1 (550ms): lượn êm sang bên trái ô 17, quay mặt phải hướng thẳng vào số 17
        const p = clamp((now - phaseStart) / APPROACH_DURATION, 0, 1)
        const ep = easeInOut(p)
        bx = lerp(phaseFrom.x, daySlot.x - 40, ep)
        by = lerp(phaseFrom.y, daySlot.y - 24, ep)
        bSize = lerp(phaseFrom.size, 150, ep)
        targetYaw = (64 * Math.PI) / 180
        forcedPitch = lerp(0.02, 0.06, ep)
        forceFly = true

        if (p >= 1) {
          phase = 'place'
          phaseStart = now
          phaseFrom = { x: bx, y: by, size: bSize }
        }
      } else if (phase === 'place' && daySlot) {
        // Nhịp 2 (600ms): hạ thấp & cúi đầu êm đặt nhẫn đúng tâm 17 (thả ở 350ms), rồi ngẩng ngắm
        const elapsed = now - phaseStart
        const p = clamp(elapsed / PLACE_DURATION, 0, 1)
        targetYaw = (64 * Math.PI) / 180
        forceFly = true

        if (elapsed <= PLACE_RELEASE_AT) {
          const dp = easeInOut(clamp(elapsed / PLACE_RELEASE_AT, 0, 1))
          bx = lerp(phaseFrom.x, daySlot.x - 36, dp)
          by = lerp(phaseFrom.y, daySlot.y - 10, dp)
          bSize = 150
          forcedPitch = lerp(0.04, 0.25, dp)
        } else {
          if (!ringReleased) {
            ringReleased = true
            if (beakRingPivot) beakRingPivot.visible = false
            placeLandedRing()
            landedBox.style.opacity = '1'
            onLandedRef.current(true)
          }
          const rp = easeOutCubic(
            clamp((elapsed - PLACE_RELEASE_AT) / (PLACE_DURATION - PLACE_RELEASE_AT), 0, 1)
          )
          bx = lerp(daySlot.x - 36, daySlot.x - 38, rp)
          by = lerp(daySlot.y - 10, daySlot.y - 22, rp)
          bSize = 150
          forcedPitch = lerp(0.25, -0.06, rp)
        }

        if (p >= 1) {
          phase = 'hop'
          phaseStart = now
          phaseFrom = { x: bx, y: by, size: bSize }
        }
      } else if (phase === 'hop' && perchSlot) {
        // Nhịp 3 (800ms): vỗ cánh lượn vòng cung mềm lên đậu góc vai phải khung lịch
        const p = clamp((now - phaseStart) / HOP_DURATION, 0, 1)
        const ep = easeOutCubic(p)
        const arcY = Math.sin(Math.PI * p) * 38
        bx = lerp(phaseFrom.x, perchSlot.x, ep)
        by = lerp(phaseFrom.y, perchSlot.y, ep) - arcY
        bSize = lerp(phaseFrom.size, perchSlot.size, ep)
        targetYaw = (-52 * Math.PI) / 180
        forceFly = p < 0.88

        if (p >= 1) {
          phase = 'perched'
          scheduleIdleAfterLand(500)
        }
      } else if (phase === 'perched' && perchSlot) {
        bx = perchSlot.x
        by = perchSlot.y
        bSize = perchSlot.size
        targetYaw = (-52 * Math.PI) / 180
        forceFly = false
      } else {
        let i = 0
        while (i < route.length - 1 && smoothScroll >= route[i + 1].T) i++
        const a = route[i]
        const b = Math.min(i + 1, route.length - 1)
        const nextSlot = route[b]
        const dir = i % 2 === 0 ? 1 : -1

        let t = 0
        if (nextSlot !== a && nextSlot.T > a.T) {
          t = easeInOut(clamp((smoothScroll - a.T) / (nextSlot.T - a.T), 0, 1))
        }
        const arc = Math.sin(Math.PI * t)
        const arcOffset = dir * arc * Math.min(paperW * 0.16, 62)

        bx = lerp(a.x, nextSlot.x, t) + arcOffset
        by = lerp(a.y, nextSlot.y, t) + (nextSlot.kind === 'day' ? -28 * t : 0)
        bSize = lerp(a.size, nextSlot.size, t)
        targetYaw = lerp(yawOf(a), yawOf(nextSlot), t)
        scrollTravelSpeed = Math.abs(targetScroll - smoothScroll)
      }

      // Kẹp lề ngang an toàn trong .paper (ngoài pha enter bay từ mép trái và nhịp approach/place trên lịch)
      if (phase !== 'enter' && phase !== 'approach' && phase !== 'place') {
        const safeMargin = Math.max(76, bSize * 0.48)
        bx = clamp(bx, safeMargin, Math.max(safeMargin, paperW - safeMargin))
      }

      if (!birdPosInited) {
        prevBirdX = bx
        prevBirdY = by
        birdPosInited = true
      }

      const vx = (bx - prevBirdX) / Math.max(dt, 0.008)
      const vy = (by - prevBirdY) / Math.max(dt, 0.008)
      const speed = Math.hypot(vx, vy)
      prevBirdX = bx
      prevBirdY = by

      // flyHold giữ trạng thái bay tối thiểu 0.38s để cánh không bị nhấp nháy
      const rawFlying =
        forceFly || (phase === 'follow' && (speed > 28 || scrollTravelSpeed > 18))
      if (rawFlying) {
        flyHold = 0.38
      } else {
        flyHold = Math.max(0, flyHold - dt)
      }
      const flying = phase !== 'perched' && (rawFlying || flyHold > 0)

      flyBlend = lerp(flyBlend, flying ? 1 : 0, 1 - Math.exp(-dt * 6))

      // Vẫy cánh phải chào khách ở màn hình đầu Hero (chu kỳ 4.8s: 2.2s vẫy, 2.6s nghỉ)
      const onHero = birdLoaded && phase === 'follow' && smoothScroll < 25 && !flying
      let targetWave = 0
      if (onHero && waveStartAt > 0) {
        const sinceWave = (now - waveStartAt) / 1000
        if (sinceWave >= 0) {
          const cycleT = sinceWave % WAVE_CYCLE
          if (cycleT < WAVE_ACTIVE) {
            targetWave = Math.sin((Math.PI * cycleT) / WAVE_ACTIVE)
          }
        }
      }
      waveBlend = lerp(waveBlend, targetWave, 1 - Math.exp(-dt * (onHero ? 10 : 14)))
      if (actions.wave) {
        actions.wave.setEffectiveWeight(onHero ? waveBlend * 4.5 : 0)
      }

      if (birdLoaded && mixer) {
        if (flying) {
          if (landTimer !== null) {
            window.clearTimeout(landTimer)
            landTimer = null
          }
          setAction(
            'fly',
            0.22,
            phase === 'approach' || phase === 'place' ? 1.15 : clamp(1.0 + speed / 1200, 1.0, 1.32)
          )
        } else if (phase === 'follow' && (wasFlying || currentActionName === 'fly')) {
          scheduleIdleAfterLand(450)
        } else if (currentActionName === null) {
          setAction('idle', 0.3, 1)
        }
        wasFlying = flying
        mixer.update(dt)
      }

      if (flying && phase === 'follow' && Math.abs(vx) > 20) {
        targetYaw = clamp(vx / 140, -1, 1) * ((66 * Math.PI) / 180)
      }
      const targetPitch =
        forcedPitch !== null
          ? forcedPitch
          : lerp(0.02, clamp(vy / 520, -0.32, 0.28), flyBlend)
      const targetBank = lerp(0, clamp(-vx / 520, -0.3, 0.3), flyBlend)

      currentYaw = lerpAngle(currentYaw, targetYaw, 1 - Math.exp(-dt * 8))
      currentPitch = lerp(currentPitch, targetPitch, 1 - Math.exp(-dt * 8))
      currentBank = lerp(currentBank, targetBank, 1 - Math.exp(-dt * 8))

      if (birdContainer) {
        birdContainer.rotation.set(currentPitch, currentYaw, currentBank)
      }

      // Kỹ thuật zoom bù trừ: nở canvas cả khi bay lẫn khi giơ cánh phải vẫy chào
      const zoomK = 1 + Math.max(flyBlend * 0.55, waveBlend * 0.34)
      if (camera) {
        camera.position.set(0, 0.05, BASE_CAM_Z * zoomK)
      }

      // Nhẫn bám sát mặt trên mỏ dưới (`Head.Lowerpeck_0376`), chỉ nghiêng đáy ra trước để không bị ngực che
      if (beakRingPivot && beakRingPivot.visible && beakTipMarker && scene) {
        scene.updateMatrixWorld(true)
        beakTipMarker.getWorldPosition(tmpBeakPos)
        tmpBeakPos.z += 0.015
        beakRingPivot.position.copy(tmpBeakPos)
        const targetSway =
          clamp(-vx / 800, -0.32, 0.32) +
          Math.sin(now / 420) * (flying ? 0.14 : 0.045)
        ringSway = lerp(ringSway, targetSway, 1 - Math.exp(-dt * 10))
        beakRingPivot.rotation.set(
          -0.22 + ringSway * 0.35,
          currentYaw * 0.65 + (currentYaw < 0 ? 0.38 : -0.38),
          ringSway
        )
      }

      // Không bob giả khi đang đậu — để animation thở/nghiêng đầu thật tự diễn
      const bobY = Math.sin(now / 150) * 3.5 * flyBlend
      birdBox.style.transform = `translate3d(${(bx - STAGE_SIZE / 2).toFixed(2)}px, ${(by + bobY - STAGE_SIZE / 2).toFixed(2)}px, 0) scale(${(((bSize * 1.25) / STAGE_SIZE) * zoomK).toFixed(4)})`

      // Bóng đổ nhẹ thay đổi mượt theo trạng thái bay/đậu
      if (Math.abs(flyBlend - lastShadowBlend) > 0.015) {
        lastShadowBlend = flyBlend
        const sy = (4 + flyBlend * 14).toFixed(1)
        const sb = (5 + flyBlend * 12).toFixed(1)
        const sa = (0.3 - flyBlend * 0.14).toFixed(2)
        birdBox.style.filter = `drop-shadow(0 ${sy}px ${sb}px rgba(66, 0, 15, ${sa}))`
      }

      if (birdLoaded && renderer && scene && camera && !document.hidden) {
        const br = birdBox.getBoundingClientRect()
        if (br.bottom >= -160 && br.top <= window.innerHeight + 160) {
          renderer.render(scene, camera)
        }
      }
    }

    raf = requestAnimationFrame(tick)

    return () => {
      destroyed = true
      cancelAnimationFrame(raf)
      if (landTimer !== null) window.clearTimeout(landTimer)
      mixer?.stopAllAction()
      mountedModel?.removeFromParent()
      envTex?.dispose()
      renderer?.dispose()
    }
  }, [containerRef])

  return (
    <>
      {/* Lớp B: Chiếc nhẫn kim cương sắc nét đặt cố định đồng tâm trên ngày 17 */}
      <div
        ref={landedBoxRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-30 will-change-transform"
        style={{
          width: `${RING_BASE}px`,
          height: `${RING_BASE}px`,
          opacity: 0,
          transition: 'opacity 0.35s ease',
          filter:
            'brightness(1.08) contrast(1.05) drop-shadow(0 3px 6px rgba(15, 0, 4, 0.65)) drop-shadow(0 0 10px rgba(236, 183, 166, 0.5))',
          transformOrigin: 'center center',
        }}
      >
        <canvas ref={landedCanvasRef} className="block h-full w-full" />
        <span
          className="ring-spark"
          style={{ left: '44%', top: '7%', width: '16px', height: '16px', animationDelay: '0s' }}
        />
        <span
          className="ring-spark"
          style={{ left: '54%', top: '14%', width: '11px', height: '11px', animationDelay: '1.35s' }}
        />
      </div>

      {/* Lớp A: Chú chim 3D Eurasian Robin ngậm nhẫn vàng trắng 3D Evermore */}
      <div
        ref={birdBoxRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-30 will-change-transform"
        style={{
          width: `${STAGE_SIZE}px`,
          height: `${STAGE_SIZE}px`,
          opacity: 0,
          transition: 'opacity 0.18s ease',
          filter: 'drop-shadow(0 4px 5px rgba(66, 0, 15, 0.30))',
          transformOrigin: 'center center',
        }}
      >
        <canvas ref={birdCanvasRef} className="block h-full w-full" />
      </div>
    </>
  )
}
