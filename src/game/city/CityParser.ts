import * as THREE from 'three'
import type RAPIER from '@dimforge/rapier3d-compat'
import type { CityManifest, LayoutCell } from '../../types/city.types'

const COLORS = {
  road: 0x2a2a2a,
  sidewalk: 0x3a3a3a,
  commercial: [0x4a6fa5, 0x3d5a80, 0x2c4a6e, 0x5a7fa0],
  residential: [0xc8a882, 0xb8956a, 0xd4b896, 0xa07850],
  roof: [0x8b3a3a, 0x5a3a2a, 0x3a5a3a, 0x7a6a4a],
  pole: 0x888888,
  hydrant: 0xcc2222,
  ground: 0x1a2a1a,
  sidewalkEdge: 0x444444,
}

function rand(min: number, max: number, seed = Math.random()) {
  return min + seed * (max - min)
}

function seededRand(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

export class CityParser {
  private scene: THREE.Scene
  private world: RAPIER.World
  private rapier: typeof RAPIER
  private meshes: THREE.Mesh[] = []

  constructor(scene: THREE.Scene, world: RAPIER.World, rapier: typeof RAPIER) {
    this.scene = scene
    this.world = world
    this.rapier = rapier
  }

  build(manifest: CityManifest): THREE.Vector3 {
    const { cellSize, streetWidth, sidewalkWidth } = manifest.city
    const layout = manifest.layout

    const rows = layout.length
    const cols = layout[0].length

    // offset to center the city
    const totalW = cols * cellSize
    const totalH = rows * cellSize
    const offsetX = -totalW / 2
    const offsetZ = -totalH / 2

    // ground plane
    this.addGround(totalW * 2, totalH * 2)

    let playerSpawn = new THREE.Vector3(offsetX + cellSize, 0.5, offsetZ + cellSize)

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cell = layout[row][col] as LayoutCell
        const cx = offsetX + col * cellSize + cellSize / 2
        const cz = offsetZ + row * cellSize + cellSize / 2

        if (cell === '+') {
          this.addRoad(cx, cz, streetWidth, streetWidth)
          this.addPropHydrants(cx, cz, streetWidth, sidewalkWidth, manifest)
          // save first intersection as spawn
          if (row === 0 && col === 0) {
            playerSpawn = new THREE.Vector3(cx, 0.5, cz + streetWidth)
          }
        } else if (cell === '-') {
          this.addRoad(cx, cz, cellSize, streetWidth)
          this.addPropPoles(cx, cz, cellSize, streetWidth, 'horizontal', manifest)
        } else if (cell === '|') {
          this.addRoad(cx, cz, streetWidth, cellSize)
          this.addPropPoles(cx, cz, streetWidth, cellSize, 'vertical', manifest)
        } else if (cell === 'B' || cell === 'H') {
          const blockSize = cellSize - streetWidth
          this.addSidewalk(cx, cz, blockSize, blockSize, sidewalkWidth)
          this.addBuildings(cx, cz, blockSize, cell, manifest, row * cols + col)
        } else if (cell === 'P') {
          const blockSize = cellSize - streetWidth
          this.addPark(cx, cz, blockSize)
        }
      }
    }

    return playerSpawn
  }

  private addGround(w: number, h: number) {
    const geo = new THREE.PlaneGeometry(w, h)
    const mat = new THREE.MeshLambertMaterial({ color: COLORS.ground })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.rotation.x = -Math.PI / 2
    mesh.receiveShadow = true
    this.scene.add(mesh)

    const body = this.world.createRigidBody(
      this.rapier.RigidBodyDesc.fixed()
    )
    const shape = this.rapier.ColliderDesc.cuboid(w / 2, 0.1, h / 2)
    this.world.createCollider(shape, body)
  }

  private addRoad(cx: number, cz: number, w: number, d: number) {
    const geo = new THREE.BoxGeometry(w, 0.1, d)
    const mat = new THREE.MeshLambertMaterial({ color: COLORS.road })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(cx, 0.05, cz)
    mesh.receiveShadow = true
    this.scene.add(mesh)
    this.meshes.push(mesh)
  }

  private addSidewalk(cx: number, cz: number, w: number, d: number, sw: number) {
    // inner road part of the block face
    const roadGeo = new THREE.BoxGeometry(w, 0.15, d)
    const roadMat = new THREE.MeshLambertMaterial({ color: COLORS.sidewalk })
    const roadMesh = new THREE.Mesh(roadGeo, roadMat)
    roadMesh.position.set(cx, 0.075, cz)
    roadMesh.receiveShadow = true
    this.scene.add(roadMesh)
    this.meshes.push(roadMesh)

    // collider
    const body = this.world.createRigidBody(this.rapier.RigidBodyDesc.fixed().setTranslation(cx, 0.075, cz))
    this.world.createCollider(this.rapier.ColliderDesc.cuboid(w / 2, 0.075, d / 2), body)
  }

  private addBuildings(cx: number, cz: number, blockSize: number, type: 'B' | 'H', manifest: CityManifest, seed: number) {
    const config = manifest.blockTypes[type]
    if (!config?.buildings) return

    const { count, height, width } = config.buildings
    const buildingCount = Math.floor(rand(count[0], count[1], seededRand(seed)))
    const padding = 3

    for (let i = 0; i < buildingCount; i++) {
      const s1 = seededRand(seed * 100 + i * 7)
      const s2 = seededRand(seed * 100 + i * 13)
      const s3 = seededRand(seed * 100 + i * 17)
      const s4 = seededRand(seed * 100 + i * 19)
      const s5 = seededRand(seed * 100 + i * 23)

      const bw = rand(width[0], width[1], s1)
      const bd = rand(width[0], width[1], s2)
      const bh = rand(height[0], height[1], s3)

      const halfBlock = blockSize / 2 - padding
      const bx = cx + rand(-halfBlock + bw / 2, halfBlock - bw / 2, s4)
      const bz = cz + rand(-halfBlock + bd / 2, halfBlock - bd / 2, s5)

      this.addBox(bx, bh / 2 + 0.15, bz, bw, bh, bd, type, seed + i)
    }
  }

  private addBox(x: number, y: number, z: number, w: number, h: number, d: number, type: 'B' | 'H', seed: number) {
    const colorArr = type === 'B' ? COLORS.commercial : COLORS.residential
    const roofArr = COLORS.roof
    const colorIdx = Math.floor(seededRand(seed * 31) * colorArr.length)
    const roofIdx = Math.floor(seededRand(seed * 37) * roofArr.length)

    // body
    const bodyGeo = new THREE.BoxGeometry(w, h * 0.9, d)
    const bodyMat = new THREE.MeshLambertMaterial({ color: colorArr[colorIdx] })
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat)
    bodyMesh.position.set(x, y - h * 0.05, z)
    bodyMesh.castShadow = true
    bodyMesh.receiveShadow = true
    this.scene.add(bodyMesh)
    this.meshes.push(bodyMesh)

    // roof
    const roofGeo = new THREE.BoxGeometry(w, h * 0.1, d)
    const roofMat = new THREE.MeshLambertMaterial({ color: roofArr[roofIdx] })
    const roofMesh = new THREE.Mesh(roofGeo, roofMat)
    roofMesh.position.set(x, y + h * 0.45, z)
    roofMesh.castShadow = true
    this.scene.add(roofMesh)
    this.meshes.push(roofMesh)

    // physics collider
    const rbDesc = this.rapier.RigidBodyDesc.fixed().setTranslation(x, y, z)
    const rb = this.world.createRigidBody(rbDesc)
    this.world.createCollider(this.rapier.ColliderDesc.cuboid(w / 2, h / 2, d / 2), rb)
  }

  private addPark(cx: number, cz: number, blockSize: number) {
    const geo = new THREE.BoxGeometry(blockSize, 0.15, blockSize)
    const mat = new THREE.MeshLambertMaterial({ color: 0x2d5a27 })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(cx, 0.075, cz)
    mesh.receiveShadow = true
    this.scene.add(mesh)
    this.meshes.push(mesh)
  }

  private addPropPoles(cx: number, cz: number, w: number, d: number, dir: 'horizontal' | 'vertical', manifest: CityManifest) {
    const { spacing, sides } = manifest.streetProps.poles
    const offset = manifest.city.streetWidth / 2 + 0.5

    const length = dir === 'horizontal' ? w : d
    const steps = Math.floor(length / spacing)

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps - 0.5) * length * 0.8
      for (const side of sides) {
        const sideSign = side === 'left' ? -1 : 1
        let px = cx, pz = cz
        if (dir === 'horizontal') {
          px = cx + t
          pz = cz + sideSign * offset
        } else {
          px = cx + sideSign * offset
          pz = cz + t
        }
        this.addPole(px, pz)
      }
    }
  }

  private addPropHydrants(cx: number, cz: number, streetW: number, _sw: number, manifest: CityManifest) {
    const off = streetW / 2 + manifest.streetProps.hydrants.offset
    const corners = [
      [cx - off, cz - off],
      [cx + off, cz - off],
      [cx - off, cz + off],
      [cx + off, cz + off],
    ]
    for (const [hx, hz] of corners) {
      this.addHydrant(hx, hz)
    }
  }

  private addPole(x: number, z: number) {
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 5, 6)
    const poleMat = new THREE.MeshLambertMaterial({ color: COLORS.pole })
    const pole = new THREE.Mesh(poleGeo, poleMat)
    pole.position.set(x, 2.5, z)
    pole.castShadow = true
    this.scene.add(pole)
    this.meshes.push(pole)

    // lamp top
    const lampGeo = new THREE.BoxGeometry(0.8, 0.15, 0.15)
    const lamp = new THREE.Mesh(lampGeo, new THREE.MeshLambertMaterial({ color: 0xffffaa }))
    lamp.position.set(x, 5.1, z)
    this.scene.add(lamp)
    this.meshes.push(lamp)

    // collider
    const rb = this.world.createRigidBody(this.rapier.RigidBodyDesc.fixed().setTranslation(x, 2.5, z))
    this.world.createCollider(this.rapier.ColliderDesc.cylinder(2.5, 0.1), rb)
  }

  private addHydrant(x: number, z: number) {
    const geo = new THREE.CylinderGeometry(0.2, 0.25, 0.7, 8)
    const mat = new THREE.MeshLambertMaterial({ color: COLORS.hydrant })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(x, 0.35, z)
    mesh.castShadow = true
    this.scene.add(mesh)
    this.meshes.push(mesh)

    const rb = this.world.createRigidBody(this.rapier.RigidBodyDesc.fixed().setTranslation(x, 0.35, z))
    this.world.createCollider(this.rapier.ColliderDesc.cylinder(0.35, 0.2), rb)
  }

  dispose() {
    for (const mesh of this.meshes) {
      mesh.geometry.dispose()
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(m => m.dispose())
      } else {
        mesh.material.dispose()
      }
      this.scene.remove(mesh)
    }
    this.meshes = []
  }
}
