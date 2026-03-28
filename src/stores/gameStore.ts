import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { CityManifest } from '../types/city.types'
import type { VehicleManifest } from '../types/vehicle.types'

export const useGameStore = defineStore('game', () => {
  const activeCity = ref<CityManifest | null>(null)
  const activeVehicle = ref<VehicleManifest | null>(null)

  function setCity(manifest: CityManifest) {
    activeCity.value = manifest
  }

  function setVehicle(manifest: VehicleManifest) {
    activeVehicle.value = manifest
  }

  function clear() {
    activeCity.value = null
    activeVehicle.value = null
  }

  return { activeCity, activeVehicle, setCity, setVehicle, clear }
})
