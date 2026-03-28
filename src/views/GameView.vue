<template>
  <div class="game-wrapper">
    <canvas ref="canvasRef" class="game-canvas" />
    <div v-if="!ready" class="loading-overlay">
      <p>Construyendo ciudad...</p>
    </div>
    <HUD v-if="ready && vehicleState" :state="vehicleState" :max-rpm="maxRpm" />
    <button class="back-btn" @click="exit">← salir</button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '../stores/gameStore'
import { GameScene } from '../game/GameScene'
import HUD from '../components/HUD.vue'
import type { VehicleState } from '../types/vehicle.types'

const router = useRouter()
const gameStore = useGameStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const ready = ref(false)
const vehicleState = ref<VehicleState | null>(null)
const maxRpm = ref(7500)

let scene: GameScene | null = null
let hudInterval: ReturnType<typeof setInterval> | null = null

onMounted(async () => {
  if (!gameStore.activeCity || !gameStore.activeVehicle || !canvasRef.value) {
    router.push('/')
    return
  }

  maxRpm.value = gameStore.activeVehicle.stats.maxRpm

  scene = new GameScene(canvasRef.value)
  await scene.init(gameStore.activeCity, gameStore.activeVehicle)
  ready.value = true

  // poll vehicle state for HUD at 30fps
  hudInterval = setInterval(() => {
    vehicleState.value = scene?.getVehicleState() ?? null
  }, 33)
})

onUnmounted(() => {
  if (hudInterval) clearInterval(hudInterval)
  scene?.destroy()
})

function exit() {
  gameStore.clear()
  router.push('/')
}
</script>

<style scoped>
.game-wrapper {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
}

.game-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  background: #0a0a0a;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  letter-spacing: 0.2em;
  color: #e8ff00;
}

.back-btn {
  position: absolute;
  top: 1rem;
  left: 1rem;
  background: transparent;
  border: 1px solid #333;
  color: #555;
  font-family: 'Courier New', monospace;
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  padding: 0.4rem 0.8rem;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
}

.back-btn:hover {
  color: #fff;
  border-color: #fff;
}
</style>
