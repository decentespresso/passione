<script setup>
import { computed, inject, onMounted, ref } from 'vue'
import { userMachineCommand } from '../composables/useMachineCommand.js'

import { getReaSettings } from '../api/rest'
import { bootReady } from '../composables/useBootReady'
import { waterStopHint } from '../composables/operationFeedback'

const startOperation = inject('startOperation')
const canStart = inject('canStart')
const machineState = inject('machineState')
const weight = inject('weight')
const settings = inject('settings')
const scale = inject('scale')
const operationSettings = inject('operationSettings', null)
const toast = inject('toast', null)

const isDispensing = computed(() => machineState.value === 'hotWater')

const volume = computed(() => settings.settings.hotWaterVolume)
const temperature = computed(() => settings.settings.hotWaterTemperature)
const bridgeSettings = ref(null)
const modeHint = computed(() => waterStopHint(bridgeSettings.value, scale.isConnected.value, volume.value))

onMounted(async () => {
  operationSettings?.syncFromWorkflow?.()
  await bootReady()
  bridgeSettings.value = await getReaSettings().catch(() => null)
})

function stopHotWater() {
  userMachineCommand('idle', toast)
}

function startHotWater() {
  startOperation('hotWater')
}

defineExpose({ stopFor: 'hotWater' })
</script>

<template>
  <div class="hotwater-page">
    <div class="hotwater-page__content">
      <!-- ACTIVE: dispensing -->
      <template v-if="isDispensing">
        <div class="hotwater-page__spacer" />

        <div class="hotwater-page__progress-section">
          <span>Volume limit</span>
          <span class="hotwater-page__timer-text">{{ volume > 0 ? `${volume} ml` : 'Not set' }}</span>
          <span class="hotwater-page__mode-hint">{{ modeHint }}</span>
          <span v-if="scale.isConnected.value && scale.timestamp.value">Scale: {{ weight.toFixed(1) }} g</span>
        </div>

        <div class="hotwater-page__spacer" />

        <button class="hotwater-page__stop-btn" aria-label="Stop hot water" @click="stopHotWater">
          Stop
        </button>
      </template>

      <!-- IDLE: fallback -->
      <template v-else>
        <div class="hotwater-page__idle">
          <div class="hotwater-page__idle-info">
            <span class="hotwater-page__idle-value">{{ temperature }}°C</span>
            <span class="hotwater-page__idle-label">Temperature</span>
          </div>
          <div class="hotwater-page__idle-info">
            <span class="hotwater-page__idle-value">{{ volume }} ml</span>
            <span class="hotwater-page__idle-label">Volume</span>
          </div>
          <button class="hotwater-page__start-btn" :disabled="!canStart('hotWater')" @click="startHotWater">
            Start Hot Water
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.hotwater-page {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.hotwater-page__content {
  flex: 1;
  padding: var(--margin-standard);
  display: flex;
  flex-direction: column;
}

.hotwater-page__spacer {
  flex: 1;
}

.hotwater-page__progress-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.hotwater-page__timer-text {
  font-size: var(--font-timer);
  font-weight: bold;
  color: var(--color-text);
}

.hotwater-page__mode-hint {
  font-size: var(--font-label);
  color: var(--color-text-secondary);
}

.hotwater-page__stop-btn,
.hotwater-page__start-btn {
  align-self: center;
  width: 100%;
  max-width: 300px;
  height: 56px;
  border-radius: var(--radius-card);
  border: none;
  color: var(--color-text);
  font-size: var(--font-title);
  font-weight: 700;
  cursor: pointer;
  margin-bottom: var(--spacing-medium);
  -webkit-tap-highlight-color: transparent;
}

.hotwater-page__stop-btn {
  background: var(--color-error);
}

.hotwater-page__start-btn {
  background: var(--color-primary);
}

.hotwater-page__stop-btn:active,
.hotwater-page__start-btn:active {
  filter: brightness(0.85);
}

.hotwater-page__idle {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  flex: 1;
}

.hotwater-page__idle-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.hotwater-page__idle-value {
  font-size: var(--font-title);
  font-weight: 600;
  color: var(--color-text);
}

.hotwater-page__idle-label {
  font-size: var(--font-caption);
  color: var(--color-text-secondary);
}
</style>
