// Perfil de negocio activo (id) o null para el personal. Vive en localStorage para que el
// cliente HTTP lo adjunte como X-Profile sin depender de ningún store.
const KEY = 'activeProfile'

export const getActiveProfile = () => localStorage.getItem(KEY) || null

export const setActiveProfile = (id) => {
  if (id) localStorage.setItem(KEY, id)
  else localStorage.removeItem(KEY)
}

// Rutas que son del dueño (cuenta, facturación, avisos, vinculación): nunca llevan el perfil.
const OWNER_ONLY = ['/auth', '/profiles', '/subscriptions', '/referrals', '/push', '/email', '/admin', '/whatsapp']

export const isOwnerOnlyUrl = (url = '') => OWNER_ONLY.some((prefix) => url.startsWith(prefix))
