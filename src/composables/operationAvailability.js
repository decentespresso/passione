// No section on older workflows means machine defaults. Explicit zeroes
// disable starts, including shortcuts and the fallback operation pages.
export function operationEnabled(workflow, state) {
  const { steamSettings, hotWaterData, rinseData } = workflow
  const positive = n => n == null || n > 0
  switch (state) {
    case 'steam': return positive(steamSettings?.duration) &&
      (steamSettings?.targetTemperature == null || steamSettings.targetTemperature >= 130)
    case 'hotWater': return positive(hotWaterData?.duration) && positive(hotWaterData?.volume)
    case 'flush': return positive(rinseData?.duration)
    default: return true
  }
}

// A disabled operation mirrors zeroes into the settings cache. These are
// never usable defaults for a subsequent explicitly enabled operation.
export function waterDuration(settings) {
  const duration = settings?.settings?.hotWaterDuration
  return duration > 0 ? duration : 60
}
