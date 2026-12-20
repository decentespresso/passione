import { ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

// A confirmed destination is an intentional action, not a second accidental
// tap. Scope the exemption to this exact navigation, never the following one.
const confirmed = new WeakSet()
export const isConfirmedLeave = to => confirmed.has(to)

export function useDraftLeave(dirty, saving, save) {
  const confirmLeave = ref(false)
  const leaveFailed = ref(false)
  let pending

  onBeforeRouteLeave(to => {
    if (saving.value) return false
    if (!dirty.value) return true
    pending?.resolve(false)
    confirmLeave.value = true
    leaveFailed.value = false
    return new Promise(resolve => { pending = { to, resolve } })
  })

  function finish(leave) {
    if (!pending || saving.value) return
    if (leave) confirmed.add(pending.to)
    pending.resolve(leave)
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
