<template>
  <canvas ref="canvasRef" class="preview-canvas" />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as THREE from 'three'
import type { VehicleManifest } from '../types/vehicle.types'

const props = defineProps<{ vehicle: VehicleManifest }>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let carGroup: THREE.Group | null = null
let animId: number | null = null

// orbit state
let isDragging = false
let prevMouse = { x: 0, y: 0 }
let rotY = 0.4
let rotX = 0.2

function buildCar(manifest: VehicleManifest): THREE.Group {
  const group = new THREE.Group()
  const { visual } = manifest
  const { bodySize, cabinSize, cabinOffset, wheelRadius, wheelWidth, parts } = visual

  const toColor = (hex: string) => new THREE.Color(hex)

  // body
  const bodyGeo = new THREE.BoxGeometry(...bodySize)
  const bodyMat = new THREE.MeshLambertMaterial({ color: toColor(parts.body.color) })
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat)
  bodyMesh.position.y = bodySize[1] / 2
  group.add(bodyMesh)

  // cabin
  const cabinGeo = new THREE.BoxGeometry(...cabinSize)
  const cabinMat = new THREE.MeshLambertMaterial({ color: toColor(parts.cabin.color) })
  const cabinMesh = new THREE.Mesh(cabinGeo, cabinMat)
  cabinMesh.position.set(cabinOffset[0], bodySize[1] + cabinOffset[1] - cabinSize[1] / 2 + cabinSize[1] / 2, cabinOffset[2])
  cabinMesh.position.y = bodySize[1] + cabinSize[1] / 2 - 0.05
  cabinMesh.position.z = cabinOffset[2]
  group.add(cabinMesh)

  // windshield strip (glass effect on front face)
  const glassGeo = new THREE.BoxGeometry(cabinSize[0] * 0.85, cabinSize[1] * 0.6, 0.05)
  const glassMat = new THREE.MeshLambertMaterial({
    color: toColor(parts.glass.color),
    transparent: true,
    opacity: 0.7,
  })
  const frontGlass = new THREE.Mesh(glassGeo, glassMat)
  frontGlass.position.set(0, bodySize[1] + cabinSize[1] / 2 - 0.05, cabinOffset[2] + cabinSize[2] / 2 + 0.01)
  group.add(frontGlass)

  const rearGlass = new THREE.Mesh(glassGeo, glassMat)
  rearGlass.position.set(0, bodySize[1] + cabinSize[1] / 2 - 0.05, cabinOffset[2] - cabinSize[2] / 2 - 0.01)
  group.add(rearGlass)

  // wheels
  const wx = bodySize[0] / 2 + wheelWidth / 2
  const wy = wheelRadius
  const wheelPositions = [
    [wx, wy, bodySize[2] * 0.3],
    [-wx, wy, bodySize[2] * 0.3],
    [wx, wy, -bodySize[2] * 0.3],
    [-wx, wy, -bodySize[2] * 0.3],
  ]

  for (const [x, y, z] of wheelPositions) {
    // tire
    const wGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 16)
    const wMat = new THREE.MeshLambertMaterial({ color: toColor(parts.wheels.color) })
    const wheel = new THREE.Mesh(wGeo, wMat)
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(x, y, z)
    group.add(wheel)

    // rim
    const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.55, wheelRadius * 0.55, wheelWidth + 0.01, 8)
    const rimMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa })
    const rim = new THREE.Mesh(rimGeo, rimMat)
    rim.rotation.z = Math.PI / 2
    rim.position.set(x, y, z)
    group.add(rim)
  }

  // headlights
  const lightGeo = new THREE.BoxGeometry(0.35, 0.18, 0.05)
  const lightMat = new THREE.MeshLambertMaterial({ color: 0xffffee, emissive: 0x444400 })
  ;[-0.6, 0.6].forEach(lx => {
    const light = new THREE.Mesh(lightGeo, lightMat)
    light.position.set(lx, bodySize[1] * 0.6, bodySize[2] / 2 + 0.01)
    group.add(light)
  })

  // taillights
  const tailMat = new THREE.MeshLambertMaterial({ color: 0xff2200, emissive: 0x330000 })
  ;[-0.6, 0.6].forEach(lx => {
    const tail = new THREE.Mesh(lightGeo, tailMat)
    tail.position.set(lx, bodySize[1] * 0.6, -bodySize[2] / 2 - 0.01)
    group.add(tail)
  })

  // center the group vertically
  group.position.y = -wheelRadius - bodySize[1] / 2 + wheelRadius

  return group
}

function init() {
  if (!canvasRef.value) return

  const canvas = canvasRef.value
  const w = canvas.clientWidth || 400
  const h = canvas.clientHeight || 300

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setSize(w, h, false)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.shadowMap.enabled = true

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100)
  camera.position.set(0, 3, 8)
  camera.lookAt(0, 0, 0)

  // lights
  const ambient = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambient)
  const sun = new THREE.DirectionalLight(0xffffff, 1.2)
  sun.position.set(5, 8, 5)
  scene.add(sun)
  const fill = new THREE.DirectionalLight(0x88aaff, 0.4)
  fill.position.set(-5, 2, -3)
  scene.add(fill)

  // floor reflection plane
  const floorGeo = new THREE.CircleGeometry(6, 32)
  const floorMat = new THREE.MeshLambertMaterial({ color: 0x111111 })
  const floor = new THREE.Mesh(floorGeo, floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.01
  scene.add(floor)

  carGroup = buildCar(props.vehicle)
  scene.add(carGroup)

  // pointer events for orbit
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)

  animate()
}

function animate() {
  animId = requestAnimationFrame(animate)
  if (!renderer || !scene || !camera || !carGroup) return

  // auto-rotate slowly when not dragging
  if (!isDragging) rotY += 0.005

  carGroup.rotation.y = rotY
  carGroup.rotation.x = Math.max(-0.4, Math.min(0.4, rotX))

  renderer.render(scene, camera)
}

function onPointerDown(e: PointerEvent) {
  isDragging = true
  prevMouse = { x: e.clientX, y: e.clientY }
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!isDragging) return
  const dx = e.clientX - prevMouse.x
  const dy = e.clientY - prevMouse.y
  rotY += dx * 0.01
  rotX += dy * 0.01
  prevMouse = { x: e.clientX, y: e.clientY }
}

function onPointerUp() {
  isDragging = false
}

watch(() => props.vehicle, (manifest) => {
  if (!scene || !carGroup) return
  scene.remove(carGroup)
  carGroup = buildCar(manifest)
  scene.add(carGroup)
})

onMounted(() => init())

onUnmounted(() => {
  if (animId !== null) cancelAnimationFrame(animId)
  if (canvasRef.value) {
    canvasRef.value.removeEventListener('pointerdown', onPointerDown)
    canvasRef.value.removeEventListener('pointermove', onPointerMove)
    canvasRef.value.removeEventListener('pointerup', onPointerUp)
  }
  renderer?.dispose()
})
</script>

<style scoped>
.preview-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: grab;
  border-radius: 4px;
}

.preview-canvas:active {
  cursor: grabbing;
}
</style>
