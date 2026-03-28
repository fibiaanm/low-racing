<template>
  <div class="landing">
    <header>
      <h1>LOW <span>RACING</span></h1>
      <p>Selecciona una ciudad</p>
    </header>

    <main>
      <div v-if="loading" class="status">Cargando ciudades...</div>
      <div v-else-if="error" class="status error">{{ error }}</div>
      <div v-else class="city-list">
        <CityCard
          v-for="city in cities"
          :key="city.id"
          :city="city"
          @select="loadCity(city)"
        />
      </div>
    </main>

    <VehicleSelectModal
      v-if="showVehicleModal && loadedCityName"
      :city-name="loadedCityName"
      @close="showVehicleModal = false"
      @confirm="onVehicleConfirmed"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import CityCard from '../components/CityCard.vue'
import VehicleSelectModal from '../components/VehicleSelectModal.vue'
import { useGameStore } from '../stores/gameStore'
import type { CityMeta, CityIndex, CityManifest } from '../types/city.types'
import type { VehicleManifest } from '../types/vehicle.types'

const router = useRouter()
const gameStore = useGameStore()

const cities = ref<CityMeta[]>([])
const loading = ref(true)
const error = ref('')
const showVehicleModal = ref(false)
const loadedCityName = ref('')

onMounted(async () => {
  try {
    const res = await fetch('/cities/index.json')
    const data: CityIndex = await res.json()
    cities.value = data.cities
  } catch (e) {
    error.value = 'No se pudieron cargar las ciudades.'
  } finally {
    loading.value = false
  }
})

async function loadCity(meta: CityMeta) {
  try {
    const res = await fetch(meta.manifest)
    const manifest: CityManifest = await res.json()
    gameStore.setCity(manifest)
    loadedCityName.value = manifest.name
    showVehicleModal.value = true
  } catch (e) {
    error.value = `Error cargando ${meta.name}`
  }
}

function onVehicleConfirmed(manifest: VehicleManifest) {
  gameStore.setVehicle(manifest)
  router.push('/game')
}
</script>

<style scoped>
.landing {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3rem 1rem;
}

header {
  text-align: center;
  margin-bottom: 3rem;
}

header h1 {
  font-size: 3.5rem;
  letter-spacing: 0.3em;
  color: #fff;
  font-weight: 900;
}

header h1 span {
  color: #e8ff00;
}

header p {
  color: #555;
  letter-spacing: 0.2em;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

.city-list {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  justify-content: center;
}

.status {
  color: #555;
  letter-spacing: 0.1em;
  font-size: 0.9rem;
}

.status.error {
  color: #ff4444;
}
</style>
