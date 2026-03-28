import RAPIER from '@dimforge/rapier3d-compat'

export class PhysicsWorld {
  world!: RAPIER.World
  private _RAPIER!: typeof RAPIER

  async init() {
    await RAPIER.init()
    this._RAPIER = RAPIER
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  }

  get rapier() {
    return this._RAPIER
  }

  step() {
    this.world.step()
  }

  destroy() {
    this.world.free()
  }
}
