<script setup>
import { ref, computed, inject, watch } from 'vue'
import { useRouter } from 'vue-router'
import BottomBar from '../components/BottomBar.vue'
import { useShotCache } from '../composables/useShotCache'
import { getShot } from '../api/rest.js'
import { groupOptions, rankBrews } from '../composables/brewGroups'
import { buildShotWorkflowUpdate } from '../composables/useComboApply'

const beans = inject('beansApi', null)
const router = useRouter()
const toast = inject('toast', null)
const updateWorkflow = inject('updateWorkflow')

const loading = ref(true)
const shotCache = useShotCache()
const groupBy = ref('bean+profile')
const applying = ref(false)
const failed = ref(false)
const shots = computed(() => shotCache.slim.value ?? [])
const groups = computed(() => rankBrews(shots.value, groupBy.value))

async function loadAllShots() {
  loading.value = true
  failed.value = false
  try {
    await shotCache.ensureSlim()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

function bestLabel(shot) {
  const date = new Date(shot.timestamp ?? shot.date)
  const when = Number.isFinite(date.getTime()) ? date.toLocaleString() : shot.id ?? shot.shotId
  return `${shot.rating}% · ${when}`
}

async function loadBest(shot) {
  if (applying.value) return
  applying.value = true
  try {
    const full = await getShot(shot.id ?? shot.shotId)
    const update = await buildShotWorkflowUpdate(full, { beans })
    await updateWorkflow(update)
    toast?.success('Workflow loaded from shot')
    router.push('/')
  } catch {
    toast?.error('Failed to load workflow')
  } finally {
    applying.value = false
  }
}

function showShots(group) {
  router.push({ path: '/history', query: { by: groupBy.value, group: group.key } })
}

function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '--'
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

watch(shotCache.slim, value => {
  if (!value) loadAllShots()
  else loading.value = false
}, { immediate: true })
</script>

<template>
  <div class="auto-fav">
    <!-- Group by selector -->
    <div class="auto-fav__filter">
      <button
        v-for="opt in groupOptions"
        :key="opt.value"
        class="auto-fav__group-btn"
        :class="{ 'auto-fav__group-btn--active': groupBy === opt.value }"
        @click="groupBy = opt.value"
      >
        {{ opt.label }}
      </button>
    </div>

    <div class="auto-fav__list">
      <div v-if="loading" class="auto-fav__loading">Analyzing shots...</div>

      <button v-else-if="failed" class="auto-fav__action-btn" @click="loadAllShots">Could not load shots · Retry</button>
      <p v-else-if="shots.length">Recent shots: {{ shots.length }} · Group averages ranked by rating. Unrated shots don’t count toward ratings. Load uses the newest top-rated shot.</p>
      <div v-else-if="groups.length === 0" class="auto-fav__empty">
        No shots recorded yet.
      </div>

      <div
        v-for="group in groups"
        :key="group.key"
        class="auto-fav__card"
      >
        <div class="auto-fav__card-header">
          <span class="auto-fav__card-title">{{ group.label }}</span>
          <span class="auto-fav__card-count">{{ group.count }} shot{{ group.count !== 1 ? 's' : '' }} · {{ group.ratedCount }} rated</span>
        </div>

        <div class="auto-fav__card-metrics">
          <div v-if="group.avgRating > 0" class="auto-fav__metric">
            <span class="auto-fav__metric-value" style="color: var(--color-warning)">{{ group.avgRating.toFixed(0) }}%</span>
            <span class="auto-fav__metric-label">Rating</span>
          </div>
          <div v-if="group.avgDose > 0" class="auto-fav__metric">
            <span class="auto-fav__metric-value">{{ group.avgDose.toFixed(1) }}g</span>
            <span class="auto-fav__metric-label">Dose</span>
          </div>
          <div v-if="group.avgYield > 0" class="auto-fav__metric">
            <span class="auto-fav__metric-value">{{ group.avgYield.toFixed(1) }}g</span>
            <span class="auto-fav__metric-label">Yield</span>
          </div>
          <div v-if="group.avgDuration > 0" class="auto-fav__metric">
            <span class="auto-fav__metric-value">{{ formatDuration(group.avgDuration) }}</span>
            <span class="auto-fav__metric-label">Duration</span>
          </div>
        </div>

        <div class="auto-fav__card-actions">
          <button v-if="group.best" class="auto-fav__action-btn" :disabled="applying" @click="loadBest(group.best)">
            Load Best Shot · {{ bestLabel(group.best) }}
          </button>
          <button class="auto-fav__action-btn auto-fav__action-btn--secondary" :disabled="applying" @click="showShots(group)">
            Show Shots
          </button>
        </div>
      </div>
    </div>

    <BottomBar title="Best Brews" @back="router.back()" />
  </div>
</template>

<style scoped>
.auto-fav {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--color-background);
}

.auto-fav__filter {
  display: flex;
  gap: 6px;
  padding: 8px 16px;
  flex-shrink: 0;
  overflow-x: auto;
}

.auto-fav__group-btn {
  padding: 10px 14px;
  min-height: var(--touch-target-min);
  border-radius: 16px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-caption);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.auto-fav__group-btn--active {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 10%, var(--color-surface));
}

.auto-fav__list {
  flex: 1;
  overflow-y: auto;
  padding: 0 16px 8px;
  -webkit-overflow-scrolling: touch;
}

.auto-fav__loading,
.auto-fav__empty {
  padding: 40px;
  text-align: center;
  color: var(--color-text-secondary);
}

.auto-fav__card {
  background: var(--color-surface);
  border-radius: var(--radius-card);
  border: 1px solid var(--color-border);
  padding: 12px;
  margin-bottom: 8px;
}

.auto-fav__card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 8px;
}

.auto-fav__card-title {
  font-size: var(--font-body);
  font-weight: 600;
  color: var(--color-text);
  word-break: break-word;
}

.auto-fav__card-count {
  font-size: var(--font-caption);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.auto-fav__card-metrics {
  display: flex;
  gap: 16px;
  margin-bottom: 10px;
}

.auto-fav__metric {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.auto-fav__metric-value {
  font-size: var(--font-md);
  font-weight: 600;
  color: var(--color-text);
}

.auto-fav__metric-label {
  font-size: var(--font-sm);
  color: var(--color-text-secondary);
}

.auto-fav__card-actions {
  display: flex;
  gap: 8px;
}

.auto-fav__action-btn {
  padding: 10px 16px;
  min-height: var(--touch-target-min);
  border-radius: 8px;
  border: none;
  background: var(--color-primary);
  color: var(--color-text);
  font-size: var(--font-caption);
  font-weight: 600;
  cursor: pointer;
}

.auto-fav__action-btn--secondary {
  background: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}
</style>
