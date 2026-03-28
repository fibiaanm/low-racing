<template>
  <div class="hud">
    <!-- top left: gear + transmission -->
    <div class="hud-gear">
      <span class="gear-mode">{{ state.transmissionMode === 'manual' ? 'MANUAL' : 'AUTO' }}</span>
      <span class="gear-value">{{ gearLabel }}</span>
      <span class="gear-label">MARCHA</span>
    </div>

    <!-- top right: engine status -->
    <div class="hud-engine" :class="{ off: !state.isEngineOn }">
      {{ state.isEngineOn ? 'MOTOR ON' : 'MOTOR OFF — R para encender' }}
    </div>

    <!-- bottom: instruments -->
    <div class="hud-instruments">
      <!-- speedometer -->
      <div class="instrument">
        <svg class="gauge" viewBox="0 0 120 70">
          <path d="M10 65 A55 55 0 0 1 110 65" fill="none" stroke="#222" stroke-width="8" stroke-linecap="round"/>
          <path
            d="M10 65 A55 55 0 0 1 110 65"
            fill="none"
            stroke="#e8ff00"
            stroke-width="8"
            stroke-linecap="round"
            :stroke-dasharray="`${speedArc} 200`"
          />
          <text x="60" y="58" text-anchor="middle" fill="#fff" font-size="18" font-family="Courier New">
            {{ Math.round(state.speed) }}
          </text>
          <text x="60" y="68" text-anchor="middle" fill="#555" font-size="7" font-family="Courier New">
            KM/H
          </text>
        </svg>
      </div>

      <!-- tachometer -->
      <div class="instrument">
        <svg class="gauge" viewBox="0 0 120 70">
          <path d="M10 65 A55 55 0 0 1 110 65" fill="none" stroke="#222" stroke-width="8" stroke-linecap="round"/>
          <!-- redline zone -->
          <path
            d="M10 65 A55 55 0 0 1 110 65"
            fill="none"
            stroke="#330000"
            stroke-width="8"
            stroke-linecap="round"
            stroke-dasharray="28 172"
            :stroke-dashoffset="-144"
          />
          <path
            d="M10 65 A55 55 0 0 1 110 65"
            fill="none"
            :stroke="isRedline ? '#ff2200' : '#00ccff'"
            stroke-width="8"
            stroke-linecap="round"
            :stroke-dasharray="`${rpmArc} 200`"
          />
          <text x="60" y="55" text-anchor="middle" fill="#fff" font-size="13" font-family="Courier New">
            {{ Math.round(state.rpm / 100) / 10 }}
          </text>
          <text x="60" y="65" text-anchor="middle" fill="#555" font-size="6" font-family="Courier New">
            ×1000 RPM
          </text>
        </svg>
      </div>

      <!-- fuel -->
      <div class="instrument-small">
        <span class="small-label">COMB</span>
        <div class="bar-track">
          <div class="bar-fill fuel" :style="{ width: state.fuel + '%' }" />
        </div>
        <span class="small-value">{{ Math.round(state.fuel) }}%</span>
      </div>

      <!-- temp -->
      <div class="instrument-small">
        <span class="small-label">TEMP</span>
        <div class="bar-track">
          <div
            class="bar-fill temp"
            :style="{ width: tempPercent + '%' }"
            :class="{ hot: state.engineTemp > 100 }"
          />
        </div>
        <span class="small-value">{{ Math.round(state.engineTemp) }}°</span>
      </div>
    </div>

    <!-- controls hint -->
    <div class="hud-controls">
      <span>W/S acelerar · A/D girar · Q/E cambios · SHIFT embrague · T auto/manual</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { VehicleState } from '../types/vehicle.types'

const props = defineProps<{ state: VehicleState; maxRpm: number }>()

const gearLabel = computed(() => {
  if (props.state.gear === 0) return 'N'
  if (props.state.gear === -1) return 'R'
  return String(props.state.gear)
})

const speedArc = computed(() =>
  Math.min((props.state.speed / 220) * 172, 172)
)

const rpmArc = computed(() =>
  Math.min((props.state.rpm / props.maxRpm) * 172, 172)
)

const isRedline = computed(() =>
  props.state.rpm > props.maxRpm * 0.88
)

const tempPercent = computed(() =>
  Math.min(((props.state.engineTemp - 60) / 60) * 100, 100)
)
</script>

<style scoped>
.hud {
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.hud-gear {
  position: absolute;
  top: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
}

.gear-mode {
  font-size: 0.6rem;
  letter-spacing: 0.2em;
  color: #555;
}

.gear-value {
  font-size: 3rem;
  font-weight: 900;
  line-height: 1;
  color: #e8ff00;
  text-shadow: 0 0 20px rgba(232, 255, 0, 0.4);
}

.gear-label {
  font-size: 0.55rem;
  letter-spacing: 0.2em;
  color: #444;
}

.hud-engine {
  position: absolute;
  top: 1rem;
  right: 1.5rem;
  font-size: 0.65rem;
  letter-spacing: 0.15em;
  color: #2ecc71;
}

.hud-engine.off {
  color: #e74c3c;
  animation: blink 1s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.hud-instruments {
  position: absolute;
  bottom: 2.5rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: flex-end;
  gap: 1rem;
}

.instrument {
  width: 120px;
}

.gauge {
  width: 100%;
  height: auto;
  display: block;
}

.instrument-small {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  width: 70px;
  padding-bottom: 0.5rem;
}

.small-label {
  font-size: 0.55rem;
  letter-spacing: 0.2em;
  color: #444;
}

.small-value {
  font-size: 0.7rem;
  color: #888;
  letter-spacing: 0.05em;
}

.bar-track {
  width: 100%;
  height: 4px;
  background: #222;
  border-radius: 2px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s;
}

.bar-fill.fuel { background: #e8ff00; }
.bar-fill.temp { background: #00ccff; }
.bar-fill.temp.hot { background: #ff4400; }

.hud-controls {
  position: absolute;
  bottom: 0.75rem;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.6rem;
  letter-spacing: 0.1em;
  color: #333;
  white-space: nowrap;
}
</style>
