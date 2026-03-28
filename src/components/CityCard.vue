<template>
  <div class="city-card" @click="emit('select')">
    <div class="city-thumbnail">
      <img v-if="city.thumbnail" :src="city.thumbnail" :alt="city.name" @error="imgError = true" />
      <div v-else class="thumbnail-placeholder">
        <span>{{ city.name[0] }}</span>
      </div>
    </div>
    <div class="city-info">
      <h2>{{ city.name }}</h2>
      <p>{{ city.description }}</p>
    </div>
    <div class="city-action">
      <button>CONDUCIR →</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { CityMeta } from '../types/city.types'

defineProps<{ city: CityMeta }>()
const emit = defineEmits<{ select: [] }>()
const imgError = ref(false)
</script>

<style scoped>
.city-card {
  border: 1px solid #333;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.2s, transform 0.2s;
  background: #111;
  max-width: 400px;
  width: 100%;
}

.city-card:hover {
  border-color: #e8ff00;
  transform: translateY(-2px);
}

.city-thumbnail {
  height: 180px;
  background: #1a1a1a;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.city-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumbnail-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #1a1a2e, #16213e);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 4rem;
  color: #e8ff00;
  font-weight: bold;
}

.city-info {
  padding: 1rem 1.25rem 0.5rem;
}

.city-info h2 {
  font-size: 1.2rem;
  letter-spacing: 0.1em;
  color: #e8ff00;
  margin-bottom: 0.4rem;
}

.city-info p {
  font-size: 0.8rem;
  color: #888;
  line-height: 1.5;
}

.city-action {
  padding: 1rem 1.25rem;
}

.city-action button {
  width: 100%;
  padding: 0.6rem;
  background: transparent;
  border: 1px solid #e8ff00;
  color: #e8ff00;
  font-family: 'Courier New', monospace;
  font-size: 0.85rem;
  letter-spacing: 0.15em;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.city-action button:hover {
  background: #e8ff00;
  color: #000;
}
</style>
