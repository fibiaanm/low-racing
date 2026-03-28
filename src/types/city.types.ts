export type LayoutCell =
  | 'B'  // commercial block
  | 'H'  // residential block
  | 'P'  // park
  | '-'  // street horizontal
  | '|'  // street vertical
  | '+'  // intersection
  | ' '  // empty (interior of block)

export interface CityMeta {
  id: string
  name: string
  description: string
  thumbnail: string
  manifest: string
}

export interface CityIndex {
  cities: CityMeta[]
}

export interface CityConfig {
  cellSize: number
  streetWidth: number
  sidewalkWidth: number
}

export interface BuildingConfig {
  count: [number, number]
  height: [number, number]
  width: [number, number]
}

export interface BlockType {
  label: 'commercial' | 'residential' | 'park'
  buildings?: BuildingConfig
  trees?: { count: [number, number] }
}

export interface StreetProps {
  poles: { spacing: number; sides: ('left' | 'right')[] }
  hydrants: { placement: 'corners'; offset: number }
  stopSigns: { placement: 'intersections' }
}

export interface Hill {
  center: [number, number]
  radius: number
  height: number
}

export interface TerrainConfig {
  hills: Hill[]
}

export interface CityManifest {
  id: string
  name: string
  description: string
  thumbnail: string
  city: CityConfig
  layout: LayoutCell[][]
  blockTypes: Record<string, BlockType>
  streetProps: StreetProps
  terrain: TerrainConfig
}
