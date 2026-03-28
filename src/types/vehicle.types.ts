export type TransmissionMode = 'manual' | 'automatic'

export interface GearRatio {
  gear: number
  ratio: number
}

export interface VehicleStats {
  mass: number
  horsepower: number
  torqueNm: number
  gearRatios: GearRatio[]
  finalDriveRatio: number
  tireFriction: number
  suspensionStiffness: number
  suspensionDamping: number
  weightDistribution: number
  maxRpm: number
  idleRpm: number
  redlineRpm: number
}

export interface VehiclePart {
  color: string
}

export interface VehicleVisual {
  bodySize: [number, number, number]
  cabinSize: [number, number, number]
  cabinOffset: [number, number, number]
  wheelRadius: number
  wheelWidth: number
  parts: {
    body: VehiclePart
    cabin: VehiclePart
    wheels: VehiclePart
    roof: VehiclePart
    glass: VehiclePart
  }
}

export interface VehicleMeta {
  id: string
  name: string
  description: string
  thumbnail: string
  manifest: string
}

export interface VehicleIndex {
  vehicles: VehicleMeta[]
}

export interface VehicleManifest {
  id: string
  name: string
  description: string
  thumbnail: string
  visual: VehicleVisual
  stats: VehicleStats
}

export interface VehicleState {
  speed: number
  rpm: number
  gear: number              // 0 = neutral, -1 = reverse
  clutch: number            // 0–1
  throttle: number          // 0–1
  brake: number             // 0–1
  engineTemp: number
  fuel: number              // 0–100
  isEngineOn: boolean
  transmissionMode: TransmissionMode
}
