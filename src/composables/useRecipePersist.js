import { ref } from 'vue'

// Stage the next library separately. The visible list, selection and success
// message must all describe the same acknowledged store write.
export function useRecipePersist(refs, ctx) {
  const { settings, toast, t, comboValues, linkedBean, selectedIndex, workflowCombos } = ctx
  const savingRecipe = ref(false)
  const saveFailed = ref(false)

  function suggestedName() {
    return linkedBean.value?.name || refs.coffeeName.value || refs.profileTitle.value || t('recipe.newRecipeName')
  }

  async function commit(combos, selected, message) {
    if (savingRecipe.value) return false
    savingRecipe.value = true
    saveFailed.value = false
    try {
      await settings.saveRecipes(combos, selected)
      toast?.success(message)
      return true
    } catch {
      saveFailed.value = true
      toast?.error(t('recipe.storeFailed'))
      return false
    } finally {
      savingRecipe.value = false
    }
  }

  function saveRecipe(index, details) {
    const combos = [...workflowCombos.value]
    const creating = index < 0
    const existing = combos[index]
    const item = creating
      ? { ...comboValues(), id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, ...details }
      : { ...existing, ...(details ?? comboValues()) }
    if (creating) combos.push(item)
    else combos[index] = item
    return commit(combos, creating ? combos.length - 1 : selectedIndex.value,
      t(creating ? 'recipe.toastCreated' : 'recipe.toastSaved', { name: item.name }))
  }

  function deleteRecipe(index) {
    const combos = [...workflowCombos.value]
    combos.splice(index, 1)
    const selected = selectedIndex.value
    // Deleting the selected recipe leaves the current brew unlinked, rather
    // than making the next Save overwrite a different recipe.
    return commit(combos, index === selected ? -1 : selected - Number(index < selected), t('recipe.deleted'))
  }

  return { savingRecipe, saveFailed, saveRecipe, deleteRecipe, suggestedName }
}
