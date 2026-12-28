export const DYE2_ID = 'dye2.reaplugin'

const MIN_VERSION = '0.1.24'.split('.').map(Number)

// Compare release components numerically. A prerelease sorts below its release;
// build metadata does not affect precedence.
function meetsMinimum(version) {
  if (typeof version !== 'string') return false
  const match = /^(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.exec(version)
  if (!match) return false
  const parts = match.slice(1, 4).map(Number)
  if (parts.some((n, i) => !Number.isSafeInteger(n) || String(n) !== match[i + 1])) return false
  for (const [i, minimum] of MIN_VERSION.entries()) {
    if (parts[i] !== minimum) return parts[i] > minimum
  }
  return !match[4]
}

export function supportsDye2Dashboard(plugins) {
  const list = Array.isArray(plugins) ? plugins : plugins?.plugins ?? plugins?.items
  return Array.isArray(list) && list.some(plugin =>
    (plugin?.id ?? plugin?.pluginId) === DYE2_ID &&
    plugin.loaded === true && meetsMinimum(plugin.version) &&
    Array.isArray(plugin.api) && plugin.api.some(endpoint =>
      endpoint?.id === 'dashboard' && endpoint.type === 'http'
    )
  )
}
