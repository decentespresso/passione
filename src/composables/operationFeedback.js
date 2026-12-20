// The bridge exposes the preference, not whether tare settled and the live
// weight stop armed. The DE1's own volume/time limits remain independent.
export function waterStopHint(settings, connected, target) {
  if (!(target > 0)) return 'No volume target · monitor dispensing'
  if (!connected) return 'No scale · machine volume/time limits'
  if (settings?.gatewayMode === 'full' || settings?.stopHotWaterAtWeight === false) {
    return 'Machine volume/time limits · weight stop off'
  }
  if (settings?.stopHotWaterAtWeight && settings.gatewayMode) {
    return `${target} g weight stop configured, not confirmed · machine volume/time limits`
  }
  return 'Weight stop unknown · machine volume/time limits'
}

export function shotEndLabel(reason) {
  switch (reason) {
    case 'targetWeight': return 'Stopped by weight'
    case 'targetVolume': return 'Stopped by volume'
    case 'apiStop': return 'Stopped by API request'
    case 'appStop': return 'Stopped by app'
    case 'machineEnded': return 'Ended by machine'
    case 'error': return 'Shot ended with an error'
    default: return ''
  }
}
