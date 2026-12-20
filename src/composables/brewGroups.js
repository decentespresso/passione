// Keys are structured, not parsed from a display label. This keeps separators
// in names, missing values, and similarly named coffees from matching by accident.
export const groupOptions = [
  { value: 'bean', label: 'Bean' },
  { value: 'profile', label: 'Profile' },
  { value: 'bean+profile', label: 'Bean + Profile' },
  { value: 'bean+profile+grinder', label: 'Bean + Profile + Grinder' },
]

export function groupIdentity(shot, mode) {
  const parts = []
  const labels = []
  if (mode.includes('bean')) {
    const name = [shot.coffeeRoaster, shot.coffeeName].filter(Boolean).join(' — ')
    parts.push([shot.coffeeRoaster, shot.coffeeName, shot.coffeeName ? null : shot.beanBatchId])
    labels.push(name || (shot.beanBatchId ? `Batch ${shot.beanBatchId}` : 'Unknown bean'))
  }
  if (mode.includes('profile')) {
    parts.push(shot.profileName)
    labels.push(shot.profileName || 'Unknown profile')
  }
  if (mode.includes('grinder')) {
    parts.push([shot.grinderModel, shot.grinderId])
    labels.push(shot.grinderModel || (shot.grinderId ? `Grinder ${shot.grinderId}` : 'Unknown grinder'))
  }
  return { key: JSON.stringify(parts), label: labels.join(' · ') }
}

function mean(shots, field) {
  const values = shots.map(s => Number(s[field])).filter(n => n > 0 && Number.isFinite(n))
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
}

// The gateway returns newest first. Keep the newest on a rating tie.
export function rankBrews(shots, mode) {
  const groups = new Map()
  for (const shot of shots) {
    const { key, label } = groupIdentity(shot, mode)
    if (!groups.has(key)) groups.set(key, { key, label, shots: [] })
    groups.get(key).shots.push(shot)
  }
  return [...groups.values()].map(({ key, label, shots }) => {
    const rated = shots.filter(s => s.rating > 0)
    const best = rated.reduce((best, s) => Number(s.rating) > Number(best?.rating ?? 0) ? s : best, null)
    return {
      key, label, count: shots.length, ratedCount: rated.length, best,
      avgRating: mean(shots, 'rating'), avgDose: mean(shots, 'doseIn'),
      avgYield: mean(shots, 'doseOut'), avgDuration: mean(shots, 'duration'),
    }
  }).sort((a, b) => b.avgRating - a.avgRating || b.ratedCount - a.ratedCount || b.count - a.count)
}
