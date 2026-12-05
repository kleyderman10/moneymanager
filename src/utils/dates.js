import { useAuthStore } from '@/stores/auth'
import { findCountry } from '@/constants/countries'

const FALLBACK_TZ = 'America/Bogota'

// Zona horaria del país del perfil; Bogotá si no hay país o es desconocido.
export const userTimeZone = () => findCountry(useAuthStore().user?.country)?.timeZone || FALLBACK_TZ

// 'YYYY-MM-DD' del día calendario de `date` en la zona `tz`.
export const toISODateInTz = (date = new Date(), tz = userTimeZone()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)

export const todayISO = (tz) => toISODateInTz(new Date(), tz)

export const shiftDaysISO = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

// Primer y último día del mes (month 1-12); sin args, el mes actual en `tz`.
export const monthRangeISO = (year, month, tz) => {
  if (year == null || month == null) [year, month] = todayISO(tz).split('-').map(Number)
  const pad = (n) => String(n).padStart(2, '0')
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { start: `${year}-${pad(month)}-01`, end: `${year}-${pad(month)}-${pad(last)}` }
}
