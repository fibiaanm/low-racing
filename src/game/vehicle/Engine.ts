import type { VehicleStats } from '../../types/vehicle.types'

export class Engine {
  private stats: VehicleStats
  rpm: number
  isOn: boolean = false

  constructor(stats: VehicleStats) {
    this.stats = stats
    this.rpm = stats.idleRpm
  }

  // torque curve: peak at ~60% of redline
  getTorque(): number {
    const normalized = this.rpm / this.stats.redlineRpm
    // simple bell curve peaking at 0.6
    const torqueFactor = Math.max(0, 1 - Math.pow((normalized - 0.6) / 0.5, 2))
    return this.stats.torqueNm * torqueFactor
  }

  update(throttle: number, clutch: number, wheelRpm: number, gear: number, dt: number) {
    if (!this.isOn) {
      this.rpm = Math.max(0, this.rpm - 500 * dt)
      return
    }

    if (clutch < 0.1) {
      // clutch fully engaged — RPM driven by wheel speed
      if (gear !== 0 && gear !== -1) {
        const gearRatio = this.getGearRatio(gear)
        this.rpm = wheelRpm * gearRatio * this.stats.finalDriveRatio
      }
    } else {
      // clutch slipping or disengaged — RPM driven by throttle
      const targetRpm = this.stats.idleRpm + throttle * (this.stats.redlineRpm - this.stats.idleRpm)
      this.rpm += (targetRpm - this.rpm) * 3 * dt
    }

    // limiter
    if (this.rpm > this.stats.redlineRpm) {
      this.rpm = this.stats.redlineRpm
    }

    // idle floor
    if (this.rpm < this.stats.idleRpm && clutch > 0.5) {
      this.rpm = this.stats.idleRpm
    }

    // stall
    if (this.rpm < this.stats.idleRpm * 0.6 && clutch < 0.3 && gear !== 0) {
      this.isOn = false
      this.rpm = 0
    }
  }

  getGearRatio(gear: number): number {
    const g = this.stats.gearRatios.find(g => g.gear === gear)
    return g ? g.ratio : 1
  }

  start() {
    this.isOn = true
    this.rpm = this.stats.idleRpm
  }

  stop() {
    this.isOn = false
  }
}
