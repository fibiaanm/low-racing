import * as THREE from 'three'
import type RAPIER from '@dimforge/rapier3d-compat'
import type { VehicleManifest, VehicleState, TransmissionMode } from '../../types/vehicle.types'
import { Engine } from './Engine'

export class Car {
  mesh!: THREE.Group
  rigidBody!: RAPIER.RigidBody
  engine: Engine
  manifest: VehicleManifest

  state: VehicleState = {
    speed: 0,
    rpm: 0,
    gear: 0,
    clutch: 1,
    throttle: 0,
    brake: 0,
    engineTemp: 80,
    fuel: 100,
    isEngineOn: false,
    transmissionMode: 'manual',
  }

  private keys: Set<string> = new Set()
  private scene: THREE.Scene
  private world: RAPIER.World
  private rapier: typeof RAPIER
  private wheelMeshes: THREE.Mesh[] = []

  constructor(scene: THREE.Scene, world: RAPIER.World, rapier: typeof RAPIER, manifest: VehicleManifest) {
    this.scene = scene
    this.world = world
    this.rapier = rapier
    this.manifest = manifest
    this.engine = new Engine(manifest.stats)
  }

  spawn(position: THREE.Vector3) {
    this.buildMesh()
    this.buildPhysics(position)
    this.bindInput()
    this.engine.start()
    this.state.isEngineOn = true
    this.state.gear = 0
    this.state.clutch = 1
  }

  private buildMesh() {
    this.mesh = new THREE.Group()
    const { visual } = this.manifest
    const { bodySize, cabinSize, cabinOffset, wheelRadius, wheelWidth, parts } = visual

    const toColor = (hex: string) => new THREE.Color(hex)

    // body
    const bodyGeo = new THREE.BoxGeometry(...bodySize)
    const bodyMat = new THREE.MeshLambertMaterial({ color: toColor(parts.body.color) })
    const body = new THREE.Mesh(bodyGeo, bodyMat)
    body.position.y = bodySize[1] / 2
    body.castShadow = true
    this.mesh.add(body)

    // cabin
    const cabinGeo = new THREE.BoxGeometry(...cabinSize)
    const cabinMat = new THREE.MeshLambertMaterial({ color: toColor(parts.cabin.color) })
    const cabin = new THREE.Mesh(cabinGeo, cabinMat)
    cabin.position.set(cabinOffset[0], bodySize[1] + cabinSize[1] / 2 - 0.05, cabinOffset[2])
    cabin.castShadow = true
    this.mesh.add(cabin)

    // glass strips
    const glassGeo = new THREE.BoxGeometry(cabinSize[0] * 0.85, cabinSize[1] * 0.6, 0.05)
    const glassMat = new THREE.MeshLambertMaterial({
      color: toColor(parts.glass.color),
      transparent: true,
      opacity: 0.7,
    })
    const fGlass = new THREE.Mesh(glassGeo, glassMat)
    fGlass.position.set(0, bodySize[1] + cabinSize[1] / 2 - 0.05, cabinOffset[2] + cabinSize[2] / 2 + 0.01)
    this.mesh.add(fGlass)

    const rGlass = new THREE.Mesh(glassGeo, glassMat)
    rGlass.position.set(0, bodySize[1] + cabinSize[1] / 2 - 0.05, cabinOffset[2] - cabinSize[2] / 2 - 0.01)
    this.mesh.add(rGlass)

    // wheels
    const wx = bodySize[0] / 2 + wheelWidth / 2
    const wy = wheelRadius
    const wheelPositions = [
      new THREE.Vector3(wx, wy, bodySize[2] * 0.3),
      new THREE.Vector3(-wx, wy, bodySize[2] * 0.3),
      new THREE.Vector3(wx, wy, -bodySize[2] * 0.3),
      new THREE.Vector3(-wx, wy, -bodySize[2] * 0.3),
    ]

    for (const pos of wheelPositions) {
      const wGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 16)
      const wMat = new THREE.MeshLambertMaterial({ color: toColor(parts.wheels.color) })
      const wheel = new THREE.Mesh(wGeo, wMat)
      wheel.rotation.z = Math.PI / 2
      wheel.position.copy(pos)
      wheel.castShadow = true
      this.mesh.add(wheel)
      this.wheelMeshes.push(wheel)

      // rim
      const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.55, wheelRadius * 0.55, wheelWidth + 0.01, 8)
      const rimMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa })
      const rim = new THREE.Mesh(rimGeo, rimMat)
      rim.rotation.z = Math.PI / 2
      rim.position.copy(pos)
      this.mesh.add(rim)
    }

    // headlights
    const lightGeo = new THREE.BoxGeometry(0.3, 0.15, 0.05)
    const lightMat = new THREE.MeshLambertMaterial({ color: 0xffffee, emissive: 0x444400 })
    ;[-0.55, 0.55].forEach(lx => {
      const l = new THREE.Mesh(lightGeo, lightMat)
      l.position.set(lx, bodySize[1] * 0.6, bodySize[2] / 2 + 0.01)
      this.mesh.add(l)
    })

    // taillights
    const tailMat = new THREE.MeshLambertMaterial({ color: 0xff2200, emissive: 0x330000 })
    ;[-0.55, 0.55].forEach(lx => {
      const t = new THREE.Mesh(lightGeo, tailMat)
      t.position.set(lx, bodySize[1] * 0.6, -bodySize[2] / 2 - 0.01)
      this.mesh.add(t)
    })

    this.scene.add(this.mesh)
  }

  private buildPhysics(position: THREE.Vector3) {
    const { bodySize } = this.manifest.visual
    const { mass, tireFriction } = this.manifest.stats

    const rbDesc = this.rapier.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y, position.z)
      .setLinearDamping(0.3)
      .setAngularDamping(2.5)

    this.rigidBody = this.world.createRigidBody(rbDesc)
    this.rigidBody.setAdditionalMass(mass, true)

    const collider = this.rapier.ColliderDesc
      .cuboid(bodySize[0] / 2, bodySize[1] / 2, bodySize[2] / 2)
      .setFriction(tireFriction)
      .setRestitution(0.1)
      .setTranslation(0, bodySize[1] / 2, 0)

    this.world.createCollider(collider, this.rigidBody)
  }

  private bindInput() {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code)

    if (this.state.transmissionMode === 'manual') {
      if (e.code === 'KeyQ') this.shiftDown()
      if (e.code === 'KeyE') this.shiftUp()
    }

    if (e.code === 'KeyR' && !this.state.isEngineOn) {
      this.engine.start()
      this.state.isEngineOn = true
    }

    if (e.code === 'KeyT') {
      this.state.transmissionMode =
        this.state.transmissionMode === 'manual' ? 'automatic' : 'manual'
    }
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code)
  }

  shiftUp() {
    const maxGear = this.manifest.stats.gearRatios.filter(g => g.gear > 0).length
    if (this.state.gear < maxGear) this.state.gear++
  }

  shiftDown() {
    if (this.state.gear > 0) this.state.gear--
    else if (this.state.gear === 0) this.state.gear = -1
    else if (this.state.gear === -1) this.state.gear = 0
  }

  update(dt: number) {
    if (!this.rigidBody) return

    const throttle = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0
    const brake = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0
    const steerLeft = this.keys.has('KeyA') || this.keys.has('ArrowLeft')
    const steerRight = this.keys.has('KeyD') || this.keys.has('ArrowRight')
    const clutchPressed = this.keys.has('ShiftLeft')

    this.state.throttle = throttle
    this.state.brake = brake
    this.state.clutch = clutchPressed ? 1 : 0

    if (this.state.transmissionMode === 'automatic') {
      this.state.clutch = 0.4
      this.autoShift()
    }

    const vel = this.rigidBody.linvel()
    const speedMs = Math.sqrt(vel.x * vel.x + vel.z * vel.z)
    const wheelCircumference = 2 * Math.PI * this.manifest.visual.wheelRadius
    const wheelRpm = (speedMs / wheelCircumference) * 60

    this.engine.update(throttle, this.state.clutch, wheelRpm, this.state.gear, dt)
    this.state.rpm = this.engine.rpm
    this.state.speed = speedMs * 3.6

    // drive force
    if (this.state.isEngineOn && this.state.gear !== 0 && this.state.clutch < 0.8) {
      const torque = this.engine.getTorque()
      const gearRatio = this.engine.getGearRatio(this.state.gear)
      const driveForce = (torque * gearRatio * this.manifest.stats.finalDriveRatio) / this.manifest.visual.wheelRadius
      const direction = this.state.gear > 0 ? -1 : 1
      const clampedForce = Math.min(driveForce * throttle, 10000)

      const rot = this.rigidBody.rotation()
      const yaw = 2 * Math.atan2(rot.y, rot.w)
      this.rigidBody.addForce({
        x: Math.sin(yaw) * clampedForce * direction,
        y: 0,
        z: Math.cos(yaw) * clampedForce * direction,
      }, true)
    }

    // brake
    if (brake > 0) {
      const lv = this.rigidBody.linvel()
      this.rigidBody.setLinvel(
        { x: lv.x * (1 - brake * 0.15), y: lv.y, z: lv.z * (1 - brake * 0.15) },
        true
      )
    }

    // steering
    if (steerLeft || steerRight) {
      const dir = steerLeft ? 1 : -1
      const strength = 0.9 * Math.min(1, speedMs / 4)
      this.rigidBody.addTorque({ x: 0, y: dir * strength, z: 0 }, true)
    }

    // sync mesh
    const pos = this.rigidBody.translation()
    const rot = this.rigidBody.rotation()
    this.mesh.position.set(pos.x, pos.y, pos.z)
    this.mesh.quaternion.set(rot.x, rot.y, rot.z, rot.w)

    // spin wheels
    const spin = (speedMs / this.manifest.visual.wheelRadius) * dt
    for (const w of this.wheelMeshes) {
      w.rotateY(spin * (this.state.gear > 0 ? 1 : -1))
    }
  }

  private autoShift() {
    const rpm = this.engine.rpm
    const { redlineRpm, idleRpm, gearRatios } = this.manifest.stats
    const maxGear = gearRatios.filter(g => g.gear > 0).length

    if (rpm > redlineRpm * 0.85 && this.state.gear < maxGear) {
      this.state.gear++
    } else if (rpm < idleRpm * 1.5 && this.state.gear > 1) {
      this.state.gear--
    }

    if (this.state.gear === 0 && this.state.throttle > 0) {
      this.state.gear = 1
    }
  }

  getPosition(): THREE.Vector3 {
    const pos = this.rigidBody.translation()
    return new THREE.Vector3(pos.x, pos.y, pos.z)
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    this.scene.remove(this.mesh)
  }
}
