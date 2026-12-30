/**
 * Mô hình 3D nhẫn cầu hôn "Evermore" (mã NDINO328LDIA), dựng theo ảnh sản phẩm từ D:\source\source.
 * Thông số: đá chủ 5.0 mm · đá tấm 1.25 mm × 4, 1.0 mm × 4, 0.9 mm × 6 · ổ 6 chấu cao.
 * Trục: vòng nhẫn trong mặt phẳng XY, ổ đá hướng +Y, ngón tay xuyên theo Z.
 */
import * as THREE from 'three'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const smooth = (w: number) => w * w * (3 - 2 * w)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const MM = 0.108

/** Kim cương giác cắt brilliant (bán kính gờ = 1, gốc ở gờ). */
export function brilliantGeometry(): THREE.BufferGeometry {
  const pt = (r: number, a: number, y: number) => V(Math.sin(a) * r, y, Math.cos(a) * r)
  const Q = Math.PI / 4
  const E = Math.PI / 8
  const T: THREE.Vector3[] = []
  const M: THREE.Vector3[] = []
  const P: THREE.Vector3[] = []
  const G: THREE.Vector3[] = []
  const B: THREE.Vector3[] = []
  for (let k = 0; k < 8; k++) {
    T[k] = pt(0.56, k * Q, 0.17)
    M[k] = pt(0.8, (k + 0.5) * Q, 0.1)
    P[k] = pt(0.42, k * Q, -0.25)
  }
  for (let j = 0; j < 16; j++) {
    G[j] = pt(1, j * E, 0.012)
    B[j] = pt(1, j * E, -0.012)
  }
  const top = V(0, 0.17, 0)
  const culet = V(0, -0.44, 0)
  const pos: number[] = []
  const ab = new THREE.Vector3()
  const ac = new THREE.Vector3()
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    ab.subVectors(b, a)
    ac.subVectors(c, a)
    ab.cross(ac)
    const m = a.clone().add(b).add(c)
    if (ab.dot(m) < 0) [b, c] = [c, b]
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  }
  const w8 = (k: number) => (k + 8) % 8
  const w16 = (j: number) => (j + 16) % 16
  for (let k = 0; k < 8; k++) {
    tri(top, T[k], T[w8(k + 1)])
    tri(T[k], T[w8(k + 1)], M[k])
    tri(T[k], M[w8(k - 1)], G[2 * k])
    tri(T[k], G[2 * k], M[k])
    tri(M[k], G[2 * k], G[2 * k + 1])
    tri(M[k], G[2 * k + 1], G[w16(2 * k + 2)])
    tri(B[2 * k], B[2 * k + 1], P[k])
    tri(B[2 * k + 1], B[w16(2 * k + 2)], P[w8(k + 1)])
    tri(B[2 * k + 1], P[w8(k + 1)], P[k])
    tri(P[k], P[w8(k + 1)], culet)
  }
  for (let j = 0; j < 16; j++) {
    tri(G[j], G[w16(j + 1)], B[w16(j + 1)])
    tri(G[j], B[w16(j + 1)], B[j])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

interface SweepSection {
  r: number
  z: number
  a: number
  t: number
  psi?: number
}

function sweep(
  fn: (th: number) => SweepSection,
  th0: number,
  th1: number,
  N: number,
  closed: boolean,
  M = 20
): THREE.BufferGeometry {
  const se = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p)
  const rows = closed ? N : N + 1
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i < rows; i++) {
    const th = lerp(th0, th1, i / N)
    const s = fn(th)
    const sn = Math.sin(th)
    const cs = Math.cos(th)
    const cp = Math.cos(s.psi || 0)
    const sp = Math.sin(s.psi || 0)
    for (let j = 0; j < M; j++) {
      const f = (j / M) * Math.PI * 2
      const dz0 = s.a * se(Math.cos(f), 0.55)
      const dr0 = s.t * se(Math.sin(f), 0.75)
      const dz = dz0 * cp - dr0 * sp
      const dr = dr0 * cp + dz0 * sp
      const R = s.r + dr
      pos.push(sn * R, cs * R, s.z + dz)
    }
  }
  for (let i = 0; i < N; i++) {
    const i2 = closed ? (i + 1) % N : i + 1
    for (let j = 0; j < M; j++) {
      const j2 = (j + 1) % M
      const a = i * M + j
      const b = i2 * M + j
      const c = i2 * M + j2
      const d = i * M + j2
      idx.push(a, b, d, b, c, d)
    }
  }
  if (!closed) {
    const caps: [number, boolean][] = [
      [0, true],
      [N, false],
    ]
    for (const [row, flip] of caps) {
      const c0 = pos.length / 3
      let cx = 0
      let cy = 0
      let cz = 0
      for (let j = 0; j < M; j++) {
        cx += pos[(row * M + j) * 3]
        cy += pos[(row * M + j) * 3 + 1]
        cz += pos[(row * M + j) * 3 + 2]
      }
      pos.push(cx / M, cy / M, cz / M)
      for (let j = 0; j < M; j++) {
        const a = row * M + j
        const b = row * M + ((j + 1) % M)
        if (flip) idx.push(c0, b, a)
        else idx.push(c0, a, b)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function ribbon(A: number) {
  const G =
    A < 0.65
      ? -0.62 * Math.pow(1 - A / 0.65, 1.2)
      : A < 1.05
        ? 2 * smooth((A - 0.65) / 0.4)
        : 2
  const phi = (Math.PI / 2) * G
  let c: number
  if (A < 0.65) c = lerp(0.2, 0.095, A / 0.65) + 0.016 * Math.sin((Math.PI * A) / 0.65)
  else if (A < 1.05) {
    const u = (A - 0.65) / 0.4
    c = 0.095 - 0.045 * Math.sin(Math.PI * u) - 0.01 * smooth(u)
  } else if (A < 1.55) c = 0.085
  else c = 0.085 * smooth(clamp01((1.95 - A) / 0.4))
  const rc = 1 + 0.07 * Math.pow(smooth(clamp01((1.15 - A) / 1.05)), 1.4)
  const up = smooth(clamp01((1.9 - A) / 0.9))
  return { phi, c, rc, a: lerp(0.06, 0.074, up), t: lerp(0.058, 0.03, up) }
}

const strandAt = (th: number, sg: 1 | -1): SweepSection => {
  const f = ribbon(Math.abs(th))
  const dip = sg > 0 ? 0.11 * smooth(clamp01(1 - Math.abs(th) / 0.62)) : 0
  return {
    ...f,
    r: f.rc + sg * f.c * Math.sin(f.phi) - dip,
    z: sg * f.c * Math.cos(f.phi),
    psi: f.phi + Math.PI / 2,
  }
}

/** Môi trường ánh sáng kiểu studio chụp trang sức. */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const env = new THREE.Scene()
  const sky = new THREE.SphereGeometry(20, 48, 24)
  const col: number[] = []
  for (let i = 0; i < sky.attributes.position.count; i++) {
    const y = sky.attributes.position.getY(i) / 20
    const v = y > 0 ? lerp(0.62, 0.95, y) : lerp(0.62, 0.08, Math.min(-y * 1.6, 1))
    col.push(v, v, v * 1.02)
  }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  env.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  const panel = (w: number, h: number, x: number, y: number, z: number, k: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })
    )
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    env.add(m)
  }
  panel(10, 3, 0, 9, 2, 3.2)
  panel(2.2, 12, -9, 1, 3, 4.0)
  panel(2.2, 12, 9, 1, 1, 3.4)
  panel(6, 4, 3, 3, 9, 2.2)
  panel(3, 12, -4, 0, -9, 0.02)
  panel(3, 12, 6, 0, -8, 0.02)
  panel(1.4, 12, -3, 0, 9, 0.03)
  panel(14, 3, 0, -6, 6, 0.05)
  const pm = new THREE.PMREMGenerator(renderer)
  const tex = pm.fromScene(env, 0.015).texture
  pm.dispose()
  return tex
}

/** Môi trường riêng cho kim cương: nền tối lấm tấm điểm sáng để giác cắt lấp lánh. */
export function gemEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const env = new THREE.Scene()
  env.background = new THREE.Color(0.42, 0.42, 0.44)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tints: [number, number, number][] = [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
    [0.75, 0.85, 1.1],
    [1.1, 0.95, 0.7],
    [1.05, 0.8, 0.95],
  ]
  for (let i = 0; i < 320; i++) {
    const u = rnd() * 2 - 1
    const f = rnd() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    const dark = rnd() < 0.42
    const k = dark ? 0.01 : 2 + rnd() * 7
    const tn = tints[Math.floor(rnd() * tints.length)]
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.35 + rnd() * 1.1, 0.35 + rnd() * 1.1),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(k * tn[0], k * tn[1], k * tn[2]),
        side: THREE.DoubleSide,
      })
    )
    m.position.set(Math.cos(f) * s * 8, u * 8, Math.sin(f) * s * 8)
    m.lookAt(0, 0, 0)
    env.add(m)
  }
  const pm = new THREE.PMREMGenerator(renderer)
  const tex = pm.fromScene(env, 0).texture
  pm.dispose()
  return tex
}

class Marquise extends THREE.Curve<THREE.Vector3> {
  private f: number
  private coneR: (y: number) => number
  private my: number

  constructor(f: number, coneR: (y: number) => number, my: number) {
    super()
    this.f = f
    this.coneR = coneR
    this.my = my
  }

  getPoint(t: number, out = new THREE.Vector3()) {
    const s = t * Math.PI * 2
    const ly = this.my + 0.075 * Math.cos(s)
    const lx = 0.045 * Math.sin(s) * Math.abs(Math.sin(s))
    const rr = this.coneR(ly)
    const f = this.f
    return out.set(
      Math.sin(f) * rr + Math.cos(f) * lx,
      ly,
      Math.cos(f) * rr - Math.sin(f) * lx
    )
  }
}

export function buildRing({
  metal = '#ecebef',
  renderer,
}: {
  metal?: string
  renderer?: THREE.WebGLRenderer
} = {}): {
  ring: THREE.Group
  stone: THREE.Mesh
  metalMat: THREE.MeshPhysicalMaterial
  gemMat: THREE.MeshPhysicalMaterial
} {
  const ring = new THREE.Group()
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(metal),
    metalness: 1,
    roughness: 0.07,
    clearcoat: 0.3,
    clearcoatRoughness: 0.05,
  })
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6f8ff,
    metalness: 1,
    roughness: 0,
    flatShading: true,
    envMapIntensity: 1.5,
    iridescence: 0.45,
    iridescenceIOR: 2.0,
    iridescenceThicknessRange: [150, 900],
  })
  if (renderer) gemMat.envMap = gemEnvironment(renderer)
  const gemGeo = brilliantGeometry()
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material = metalMat) => {
    const m = new THREE.Mesh(geo, mat)
    ring.add(m)
    return m
  }
  const Y = V(0, 1, 0)
  const gemAt = (p: THREE.Vector3, dir: THREE.Vector3, R: number) => {
    const m = add(gemGeo, gemMat)
    m.scale.setScalar(R)
    m.position.copy(p)
    m.quaternion.setFromUnitVectors(Y, dir.clone().normalize())
    return m
  }
  const beads: [THREE.Vector3, number][] = []
  const radial = (th: number) => V(Math.sin(th), Math.cos(th), 0)

  /* đai trơn phẳng ở đáy */
  add(sweep(() => ({ r: 1, z: 0, a: 0.106, t: 0.064 }), 1.66, 2 * Math.PI - 1.66, 120, false, 24))

  /* hai sợi xoắn */
  add(sweep((th) => strandAt(th, 1), -1.98, 1.98, 420, false))
  for (const q of [1, -1] as const) {
    add(sweep((th) => strandAt(th, -1), q * 0.1, q * 1.98, 220, false))
  }

  /* cổ ổ */
  const collar = add(new THREE.TorusGeometry(0.125, 0.034, 14, 64))
  collar.rotation.x = Math.PI / 2
  collar.position.y = 1.235

  for (const q of [1, -1] as const) {
    const a0 = 0.22
    const a1 = 0.62
    add(
      sweep(
        (th) => {
          const A = Math.abs(th)
          const f = ribbon(A)
          const k = Math.pow(Math.sin(Math.PI * clamp01((A - a0) / (a1 - a0))), 0.5)
          return {
            r: f.rc - 0.018,
            z: 0,
            a: Math.max(f.c - f.t * 0.6, 0.01) * k + 0.004,
            t: 0.03 * k + 0.008,
          }
        },
        q * a0,
        q * a1,
        80,
        false,
        16
      )
    )
    const shoulderGems: [number, number][] = [
      [0.3, 1.0],
      [0.42, 1.25],
      [0.54, 1.0],
    ]
    for (const [A, mm] of shoulderGems) {
      const th = q * A
      const f = ribbon(A)
      const n = radial(th)
      gemAt(n.clone().multiplyScalar(f.rc + 0.012), n, (mm * MM) / 2)
    }
  }

  /* viền hạt milgrain dọc hai mép sợi M */
  for (let th = -1.56; th <= 1.56; th += 0.024) {
    const s = strandAt(th, 1)
    const n = radial(th)
    const cp = Math.cos(s.psi || 0)
    const sp = Math.sin(s.psi || 0)
    for (const e of [1, -1]) {
      const k = s.a * 0.92 + 0.01
      const z = s.z + e * k * cp + Math.sign(s.z || 1) * 0.45 * s.t
      const r = s.r + e * k * sp
      beads.push([n.clone().multiplyScalar(r).setZ(z), 0.022])
    }
  }

  /* vòng hạt thắt eo nơi hai sợi bắt chéo */
  for (const q of [1, -1]) {
    const th = q * 0.86
    const f = ribbon(0.86)
    const n = radial(th)
    for (let i = 0; i < 10; i++) {
      const g = (i / 10) * Math.PI * 2
      const rr = f.c + f.a + 0.012
      beads.push([
        n
          .clone()
          .multiplyScalar(f.rc + Math.sin(g) * rr * 0.8)
          .setZ(Math.cos(g) * rr),
        0.017,
      ])
    }
  }

  /* mũi chữ V phía trước */
  {
    const m = strandAt(0, 1)
    const c = V(0, m.r + 0.01, m.z + 0.06)
    const dir = V(0, 0.25, 1)
    gemAt(c, dir, (0.9 * MM) / 2)
    for (let i = 0; i < 8; i++) {
      const g = (i / 8) * Math.PI * 2
      const ex = V(1, 0, 0)
      const ey = V(0, 1, 0)
      beads.push([
        c
          .clone()
          .add(ex.multiplyScalar(Math.cos(g) * 0.066))
          .add(ey.multiplyScalar(Math.sin(g) * 0.066)),
        0.016,
      ])
    }
  }

  /* chùm hạt dưới cổ ổ */
  for (let i = 0; i < 22; i++) {
    const g = (i / 22) * Math.PI * 2
    beads.push([V(Math.sin(g) * 0.16, 1.205, Math.cos(g) * 0.16), 0.02])
    if (i % 2 === 0) beads.push([V(Math.sin(g) * 0.12, 1.17, Math.cos(g) * 0.12), 0.018])
  }

  /* ổ đá 6 chấu cao */
  const GIRDLE = 1.6
  const STONE = (5.0 * MM) / 2
  const prongPts: [number, number][] = [
    [0.09, 1.17],
    [0.15, 1.3],
    [0.225, 1.46],
    [0.285, 1.6],
    [0.283, 1.665],
    [0.256, 1.705],
  ]
  for (let k = 0; k < 6; k++) {
    const f = Math.PI / 6 + (k * Math.PI) / 3
    const pts = prongPts.map(([p, y]) => V(Math.sin(f) * p, y, Math.cos(f) * p))
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.024, 12))
    const tip = add(new THREE.SphereGeometry(0.029, 16, 12))
    tip.position.copy(pts[pts.length - 1])
  }
  const hoop = (rad: number, y: number, tube: number) => {
    const m = add(new THREE.TorusGeometry(rad, tube, 12, 72))
    m.rotation.x = Math.PI / 2
    m.position.y = y
  }
  hoop(0.15, 1.3, 0.018)
  hoop(0.235, 1.485, 0.011)

  const coneR = (y: number) => lerp(0.15, 0.235, (y - 1.3) / (1.485 - 1.3))
  const MY = 1.39
  for (let k = 0; k < 6; k++) {
    const f = (k * Math.PI) / 3
    add(new THREE.TubeGeometry(new Marquise(f, coneR, MY), 64, 0.012, 8, true))
    gemAt(
      V(Math.sin(f) * coneR(MY), MY, Math.cos(f) * coneR(MY)),
      V(Math.sin(f), 0.3, Math.cos(f)),
      (0.9 * MM) / 2
    )
  }
  const stone = gemAt(V(0, GIRDLE, 0), Y, STONE)

  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), metalMat, beads.length)
  const m4 = new THREE.Matrix4()
  beads.forEach(([p, r], i) => inst.setMatrixAt(i, m4.makeScale(r, r, r).setPosition(p)))
  ring.add(inst)

  ring.position.y = -0.36
  return { ring, stone, metalMat, gemMat }
}
