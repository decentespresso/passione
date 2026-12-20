<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <button class="stop-button" type="button">{{ t('operations.stop') }}</button>
</template>

<style scoped>
.stop-button {
  min-width: 128px;
  min-height: 52px;
  background: var(--color-error);
  color: #111;
  font-size: var(--font-subtitle);
  font-weight: 700;
  border: none;
  border-radius: var(--radius-button);
  cursor: pointer;
}

.stop-button:active {
  filter: brightness(0.85);
}
</style>
