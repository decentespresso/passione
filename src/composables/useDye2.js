import { onMounted, ref } from 'vue'
import { GATEWAY_URL } from '../api/gateway'
import { getPlugins } from '../api/rest'
import { bootReady } from './useBootReady'
import { DYE2_ID, supportsDye2Dashboard } from './dye2Dashboard.js'

const dashboardUrl = `${GATEWAY_URL}/api/v1/plugins/${DYE2_ID}/dashboard`
let inFlight = null

// Share concurrent checks, but never cache a result across Catalog visits.
function checkDashboard() {
  inFlight ??= bootReady()
    .then(() => getPlugins())
    .then(supportsDye2Dashboard)
    .catch(() => false)
    .finally(() => { inFlight = null })
  return inFlight
}

export function useDye2() {
  const dashboard = ref(null)
  onMounted(async () => {
    if (await checkDashboard()) dashboard.value = dashboardUrl
  })
  return { dashboard }
}
