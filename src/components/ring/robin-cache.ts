import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export interface PreparedRobin {
  model: THREE.Group
  animations: THREE.AnimationClip[]
  beakTipMarker: THREE.Object3D | null
}

let robinPromise: Promise<PreparedRobin> | null = null
let ringImgPromise: Promise<HTMLImageElement> | null = null

/**
 * Tải & chuẩn bị sẵn mô hình chim 3D Eurasian Robin đúng 1 lần duy nhất (singleton cache).
 * Gọi sớm từ lúc mở màn phong bì để khi bấm mở thiệp là chú chim xuất hiện ngay 0ms chờ đợi.
 */
export function preloadRobinModel(): Promise<PreparedRobin> {
  if (robinPromise) return robinPromise

  const loader = new GLTFLoader()
  robinPromise = loader
    .loadAsync('/models/robin.glb')
    .then((gltf) => {
      const model = gltf.scene

      model.traverse((obj) => {
        const name = obj.name || ''
        if (
          name.includes('Cylinder') ||
          name.includes('Plane') ||
          name.includes('Leg.Props.002') ||
          name.includes('Leg.Props.003')
        ) {
          obj.visible = false
          return
        }
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh
          mesh.frustumCulled = false
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          for (const mat of mats) {
            const mName = (mat.name || '').toLowerCase()
            if (mName.includes('body') || mName.includes('feather')) {
              const std = mat as THREE.MeshStandardMaterial
              std.metalness = Math.min(std.metalness ?? 0, 0.12)
              std.roughness = mName.includes('feather')
                ? Math.max(std.roughness ?? 0.65, 0.62)
                : Math.max(std.roughness ?? 0.58, 0.55)
              std.envMapIntensity = 0.85
              std.needsUpdate = true
            } else if (mName.includes('eyes')) {
              const phys = mat as THREE.MeshPhysicalMaterial
              phys.metalness = 0.05
              phys.roughness = 0.08
              if ('clearcoat' in phys) {
                phys.clearcoat = 1
                phys.clearcoatRoughness = 0.04
              }
              phys.needsUpdate = true
            }
          }
        }
      })

      // Chuẩn hoá theo CHIỀU CAO THÂN (sizeVec.y) thay vì sải cánh bind-pose
      model.updateMatrixWorld(true)
      const box = new THREE.Box3()
      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && obj.visible) {
          const b = new THREE.Box3().setFromObject(obj)
          if (!b.isEmpty()) box.union(b)
        }
      })
      const sizeVec = box.getSize(new THREE.Vector3())
      const centerVec = box.getCenter(new THREE.Vector3())
      const normScale = 1.05 / Math.max(sizeVec.y, 0.001)
      model.scale.setScalar(normScale)
      model.position.set(
        -centerVec.x * normScale,
        -centerVec.y * normScale,
        -centerVec.z * normScale
      )

      // Gắn marker vô hình trên mặt trên mỏ dưới `Head.Lowerpeck_0376` (đúng giữa 2 mỏ khi khép, đi theo mỏ dưới khi mở mồm)
      let beakBone: THREE.Object3D | null = null
      model.traverse((obj) => {
        if (obj.name === 'Head.Lowerpeck_0376') beakBone = obj
      })
      if (!beakBone) {
        model.traverse((obj) => {
          if (!beakBone && (obj.name === 'Head.Upperpeck_0371' || obj.name === 'Head_0370')) {
            beakBone = obj
          }
        })
      }

      let beakTipMarker: THREE.Object3D | null = null
      if (beakBone) {
        beakTipMarker = new THREE.Object3D()
        beakTipMarker.position.set(0, 0.0185, 0.0024)
        ;(beakBone as THREE.Object3D).add(beakTipMarker)
      }

      return {
        model,
        animations: gltf.animations,
        beakTipMarker,
      }
    })
    .catch((err) => {
      robinPromise = null
      throw err
    })

  return robinPromise
}

/** Tải trước ảnh nhẫn kim cương sắc nét đặt trên ngày cưới (17). */
export function preloadLandedRingImage(): Promise<HTMLImageElement> {
  if (ringImgPromise) return ringImgPromise
  ringImgPromise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = (err) => {
      ringImgPromise = null
      reject(err)
    }
    img.src = '/images/spin/00.webp'
  })
  return ringImgPromise
}
