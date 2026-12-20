import { inject, ref } from 'vue'
import { useI18n } from 'vue-i18n'

// Standalone profile selection changes the next brew, never the library.
// Recipe/shot loaders send their full workflow in a single, separate PUT.
export function useProfileActivation() {
  const updateWorkflow = inject('updateWorkflow')
  const toast = inject('toast', null)
  const { t } = useI18n()
  const applying = ref(false)

  async function activateProfile(profile) {
    if (!profile || applying.value) return false
    applying.value = true
    try {
      const confirmed = await updateWorkflow({ profile })
      toast?.success(t('profile.activated', { title: confirmed.profile.title }))
      return true
    } catch {
      toast?.error(t('profile.activationFailed'))
      return false
    } finally {
      applying.value = false
    }
  }

  return { applying, activateProfile }
}
