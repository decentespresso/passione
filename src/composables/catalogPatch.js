import { deepEqual } from './useComboDirty.js'

// Bridge merges top-level fields. Compare with the form as opened, not with
// the current list: another editor may have refreshed that list mid-edit.
export function changedFields(original, edited) {
  return Object.fromEntries(Object.entries(edited).filter(([key, value]) =>
    !deepEqual(original[key], value)
  ))
}

export function grinderPatch(original, edited) {
  const { extras, ...fields } = edited
  const patch = changedFields(original, fields)
  const changes = changedFields(original.extras ?? {}, extras)
  if (Object.keys(changes).length) patch.extras = changes
  return patch
}

export function mergeGrinderExtras(id, current, changes) {
  const existing = current?.extras ?? {}
  if (current?.id !== id || typeof existing !== 'object' || Array.isArray(existing)) {
    throw new Error('Cannot refresh grinder metadata')
  }
  const extras = { ...existing }
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined) delete extras[key]
    else extras[key] = value
  }
  return extras
}
