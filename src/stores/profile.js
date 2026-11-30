import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { profilesAPI } from '@/api'
import { getActiveProfile, setActiveProfile } from '@/utils/activeProfile'

export const useProfileStore = defineStore('profile', () => {
  const personal = ref(null)
  const businesses = ref([])
  const max = ref(2)
  const loaded = ref(false)
  // La prueba de Negocios se ofrece una vez, al crear el primer negocio.
  const trialAvailable = ref(false)

  const activeId = computed(() => {
    const id = getActiveProfile()
    // Antes de cargar la lista se confía en el id guardado, así el inicio no parpadea como personal.
    if (!loaded.value) return id
    return businesses.value.some((b) => b.id === id) ? id : null
  })
  const active = computed(() => businesses.value.find((b) => b.id === activeId.value) || personal.value)
  const isBusiness = computed(() => Boolean(activeId.value))
  const canCreate = computed(() => businesses.value.length < max.value)

  const load = async () => {
    try {
      const { data } = await profilesAPI.list()
      personal.value = data.personal
      businesses.value = data.businesses
      max.value = data.max
      trialAvailable.value = Boolean(data.business?.trialAvailable)
      loaded.value = true
      // El perfil guardado ya no existe (archivado): vuelve al personal.
      if (getActiveProfile() && !activeId.value) {
        setActiveProfile(null)
        window.location.reload()
      }
    } catch {
      // Sin perfiles el app sigue funcionando con la cuenta personal.
    }
  }

  // Todo lo cargado pertenece al perfil anterior: recargar es lo más simple y seguro.
  const select = (id) => {
    if ((id || null) === activeId.value) return
    setActiveProfile(id)
    window.location.reload()
  }

  const create = async (name) => {
    try {
      const { data } = await profilesAPI.create({ name })
      select(data.id)
      return { success: true }
    } catch (e) {
      return { success: false, message: e.response?.data?.message, code: e.response?.data?.code }
    }
  }

  const clear = () => setActiveProfile(null)

  return { personal, businesses, max, loaded, trialAvailable, activeId, active, isBusiness, canCreate, load, select, create, clear }
})
