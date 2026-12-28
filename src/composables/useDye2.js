/**
 * Composable for detecting the optional dye2 ReaPrime plugin.
 *
 * Dye2 ships as a ReaPrime plugin (`dye2.reaplugin`) and adds bean/grinder
 * recipes, auto-favourites, shot editing and the dashboard on top of the core
 * bean/grinder/workflow API. Passione uses dye2's surfaces when it is present
 * and falls back to its own implementations otherwise.
 *
 * Singleton — same instance returned on every call.
 */

import { ref } from 'vue'
import { getPlugins } from '../api/rest'
import { bootReady } from './useBootReady'

const PLUGIN_ID = 'dye2.reaplugin'

let _instance = null

export function useDye2() {
  if (_instance) return _instance

  const available = ref(false)
  const checked = ref(false)
  const loading = ref(false)
  let inFlight = null

  async function check() {
    if (inFlight) return inFlight
    inFlight = (async () => {
      loading.value = true
      try {
        const plugins = await getPlugins()
        const list = Array.isArray(plugins)
          ? plugins
          : (plugins?.plugins ?? plugins?.items ?? [])
        available.value = list.some(
          (p) => p && (p.id === PLUGIN_ID || p.pluginId === PLUGIN_ID) && p.loaded !== false
        )
      } catch (e) {
        available.value = false
      } finally {
        checked.value = true
        loading.value = false
        inFlight = null
      }
    })()
    return inFlight
  }

  const instance = { available, checked, loading, check, recheck: check }
  // Assign before scheduling so synchronous double-calls share one instance.
  _instance = instance

  // Gate behind bootReady per boot-quiet rules; still run even if bootReady rejects.
  bootReady().then(() => check()).catch(() => check())

  return instance
}
