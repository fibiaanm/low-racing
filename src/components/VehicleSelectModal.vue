<template>
  <Teleport to="body">
    <div class="modal-backdrop" @click.self="emit('close')">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">
            <span class="label">SELECCIONA TU VEHÍCULO</span>
            <span class="city-name">{{ cityName }}</span>
          </div>
          <button class="close-btn" @click="emit('close')">✕</button>
        </div>

        <div class="modal-body">
          <!-- vehicle list -->
          <div class="vehicle-list">
            <div
              v-if="loadingVehicles"
              class="list-status"
            >Cargando...</div>
            <template v-else>
              <button
                v-for="v in vehicles"
                :key="v.id"
                class="vehicle-item"
                :class="{ active: selected?.id === v.id }"
                @click="selectVehicle(v)"
              >
                <span class="v-name">{{ v.name }}</span>
                <span class="v-desc">{{ v.description }}</span>
              </button>
            </template>
          </div>

          <!-- 3D preview -->
          <div class="preview-area">
            <div v-if="!selectedManifest" class="preview-empty">
              Selecciona un vehículo
            </div>
            <template v-else>
              <VehiclePreview :vehicle="selectedManifest" class="preview" />
              <div class="vehicle-stats">
                <div class="stat">
                  <span class="stat-label">MASA</span>
                  <span class="stat-value">{{ selectedManifest.stats.mass }} kg</span>
                </div>
                <div class="stat">
                  <span class="stat-label">POTENCIA</span>
                  <span class="stat-value">{{ selectedManifest.stats.horsepower }} HP</span>
                </div>
                <div class="stat">
                  <span class="stat-label">TORQUE</span>
                  <span class="stat-value">{{ selectedManifest.stats.torqueNm }} Nm</span>
                </div>
                <div class="stat">
                  <span class="stat-label">REDLINE</span>
                  <span class="stat-value">{{ selectedManifest.stats.redlineRpm.toLocaleString() }} rpm</span>
                </div>
                <div class="stat">
                  <span class="stat-label">MARCHAS</span>
                  <span class="stat-value">{{ selectedManifest.stats.gearRatios.filter(g => g.gear > 0).length }}</span>
                </div>
                <div class="stat">
                  <span class="stat-label">FRICCIÓN</span>
                  <span class="stat-value">{{ selectedManifest.stats.tireFriction }}</span>
                </div>
              </div>
            </template>
          </div>
        </div>

        <div class="modal-footer">
          <button
            class="start-btn"
            :disabled="!selectedManifest"
            @click="confirm"
          >
            CONDUCIR →
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import VehiclePreview from './VehiclePreview.vue'
import type { VehicleMeta, VehicleIndex, VehicleManifest } from '../types/vehicle.types'

defineProps<{ cityName: string }>()
const emit = defineEmits<{
  close: []
  confirm: [manifest: VehicleManifest]
}>()

const vehicles = ref<VehicleMeta[]>([])
const loadingVehicles = ref(true)
const selected = ref<VehicleMeta | null>(null)
const selectedManifest = ref<VehicleManifest | null>(null)

onMounted(async () => {
  const res = await fetch('/vehicles/index.json')
  const data: VehicleIndex = await res.json()
  vehicles.value = data.vehicles
  loadingVehicles.value = false
  // auto-select first
  if (data.vehicles.length > 0) selectVehicle(data.vehicles[0])
})

async function selectVehicle(meta: VehicleMeta) {
  selected.value = meta
  const res = await fetch(meta.manifest)
  selectedManifest.value = await res.json()
}

function confirm() {
  if (selectedManifest.value) emit('confirm', selectedManifest.value)
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(4px);
}

.modal {
  background: #0d0d0d;
  border: 1px solid #2a2a2a;
  border-radius: 8px;
  width: min(900px, 95vw);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #1a1a1a;
}

.modal-title {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.label {
  font-size: 0.7rem;
  letter-spacing: 0.2em;
  color: #e8ff00;
}

.city-name {
  font-size: 0.85rem;
  color: #555;
  letter-spacing: 0.1em;
}

.close-btn {
  background: transparent;
  border: none;
  color: #555;
  font-size: 1rem;
  cursor: pointer;
  padding: 0.25rem 0.5rem;
  transition: color 0.15s;
}

.close-btn:hover { color: #fff; }

.modal-body {
  display: grid;
  grid-template-columns: 220px 1fr;
  flex: 1;
  overflow: hidden;
  min-height: 420px;
}

.vehicle-list {
  border-right: 1px solid #1a1a1a;
  overflow-y: auto;
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.list-status {
  color: #444;
  font-size: 0.8rem;
  letter-spacing: 0.1em;
  padding: 1rem;
}

.vehicle-item {
  background: transparent;
  border: 1px solid #222;
  border-radius: 4px;
  color: #888;
  padding: 0.75rem;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
  font-family: 'Courier New', monospace;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.vehicle-item:hover {
  border-color: #444;
  color: #ccc;
}

.vehicle-item.active {
  border-color: #e8ff00;
  color: #fff;
  background: #111;
}

.v-name {
  font-size: 0.9rem;
  font-weight: bold;
  letter-spacing: 0.05em;
}

.v-desc {
  font-size: 0.72rem;
  color: #555;
  line-height: 1.4;
}

.vehicle-item.active .v-desc { color: #888; }

.preview-area {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.preview-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #333;
  font-size: 0.85rem;
  letter-spacing: 0.15em;
}

.preview {
  flex: 1;
  min-height: 0;
}

.vehicle-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid #1a1a1a;
}

.stat {
  padding: 0.6rem 1rem;
  border-right: 1px solid #1a1a1a;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.stat:nth-child(3n) { border-right: none; }

.stat-label {
  font-size: 0.6rem;
  letter-spacing: 0.15em;
  color: #444;
}

.stat-value {
  font-size: 0.85rem;
  color: #e8ff00;
  letter-spacing: 0.05em;
}

.modal-footer {
  padding: 1rem 1.5rem;
  border-top: 1px solid #1a1a1a;
  display: flex;
  justify-content: flex-end;
}

.start-btn {
  background: transparent;
  border: 1px solid #e8ff00;
  color: #e8ff00;
  font-family: 'Courier New', monospace;
  font-size: 0.85rem;
  letter-spacing: 0.2em;
  padding: 0.6rem 2rem;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.start-btn:hover:not(:disabled) {
  background: #e8ff00;
  color: #000;
}

.start-btn:disabled {
  opacity: 0.3;
  cursor: default;
}
</style>
