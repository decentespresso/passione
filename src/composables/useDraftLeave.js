import { ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

export function useDraftLeave(dirty, saving, save) {
  const confirmLeave = ref(false)
  const leaveFailed = ref(false)
  let pending

  onBeforeRouteLeave(() => {
    if (saving.value) return false
    if (!dirty.value) return true
    pending?.(false)
    confirmLeave.value = true
    leaveFailed.value = false
    return new Promise(resolve => { pending = resolve })
  })

  function finish(leave) {
    if (!pending || saving.value) return
    pending(leave)
    pending = null
    confirmLeave.value = false
  }

  async function saveAndLeave() {
    if (!pending || saving.value) return
    leaveFailed.value = false
    if (await save()) finish(true)
    else leaveFailed.value = true
  }

  return {
    confirmLeave, leaveFailed, saveAndLeave,
    discardAndLeave: () => finish(true),
    cancelLeave: () => finish(false),
  }
}
