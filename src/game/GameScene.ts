import * as THREE from 'three'
import { PhysicsWorld } from './physics/PhysicsWorld'
import { CityParser } from './city/CityParser'
import { Car } from './vehicle/Car'
import type { CityManifest } from '../types/city.types'
import type { VehicleManifest, VehicleState } from '../types/vehicle.types'

export class GameScene {
  private canvas: HTMLCanvasElement
  private renderer!: THREE.WebGLRenderer
  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private physics!: PhysicsWorld
  private cityParser!: CityParser
  private car!: Car
  private animId: number | null = null
  private lastTime = 0
  private resizeObserver!: ResizeObserver

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
  }

  async init(cityManifest: CityManifest, vehicleManifest: VehicleManifest) {
    this.setupRenderer()
    this.setupScene()
    this.setupCamera()
    this.setupLights()

    this.physics = new PhysicsWorld()
    await this.physics.init()

    this.cityParser = new CityParser(this.scene, this.physics.world, this.physics.rapier)
    const spawnPoint = this.cityParser.build(cityManifest)

    this.car = new Car(this.scene, this.physics.world, this.physics.rapier, vehicleManifest)
    this.car.spawn(spawnPoint)

    this.setupResize()
    this.loop(0)
  }

  private setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
  }

  private setupScene() {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x87ceeb)
    this.scene.fog = new THREE.Fog(0x87ceeb, 80, 220)
  }

  private setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      60,
      this.canvas.clientWidth / this.canvas.clientHeight,
      0.1,
      500
    )
    this.camera.position.set(0, 6, 14)
  }

  private setupLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.5)
    this.scene.add(ambient)

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.4)
    sun.position.set(60, 100, 40)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.near = 0.5
    sun.shadow.camera.far = 400
    sun.shadow.camera.left = -150
    sun.shadow.camera.right = 150
    sun.shadow.camera.top = 150
    sun.shadow.camera.bottom = -150
    this.scene.add(sun)

    const fill = new THREE.DirectionalLight(0x88aaff, 0.3)
    fill.position.set(-40, 20, -40)
    this.scene.add(fill)
  }

  private setupResize() {
    this.resizeObserver = new ResizeObserver(() => {
      const w = this.canvas.clientWidth
      const h = this.canvas.clientHeight
      this.renderer.setSize(w, h, false)
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
    })
    this.resizeObserver.observe(this.canvas)
  }

  private loop(time: number) {
    this.animId = requestAnimationFrame(t => this.loop(t))
    const dt = Math.min((time - this.lastTime) / 1000, 0.05)
    this.lastTime = time

    this.physics.step()
    this.car.update(dt)
    this.updateCamera()
    this.renderer.render(this.scene, this.camera)
  }

  private updateCamera() {
    const carPos = this.car.getPosition()
    const rot = this.car.rigidBody.rotation()
    const yaw = 2 * Math.atan2(rot.y, rot.w)

    const distance = 10
    const height = 4.5
    const targetX = carPos.x + Math.sin(yaw) * distance
    const targetZ = carPos.z + Math.cos(yaw) * distance

    this.camera.position.lerp(
      new THREE.Vector3(targetX, carPos.y + height, targetZ),
      0.08
    )
    this.camera.lookAt(carPos.x, carPos.y + 1, carPos.z)
  }

  getVehicleState(): VehicleState | null {
    return this.car?.state ?? null
  }

  destroy() {
    if (this.animId !== null) cancelAnimationFrame(this.animId)
    this.resizeObserver?.disconnect()
    this.car?.destroy()
    this.cityParser?.dispose()
    this.physics?.destroy()
    this.renderer.dispose()
  }
}
