import { describe, it, expect, vi } from 'vitest'
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ user: { country: 'ES' } }) }))
import { userTimeZone, toISODateInTz, todayISO, shiftDaysISO, monthRangeISO } from './dates'

describe('dates', () => {
  it('userTimeZone uses profile country', () => {
    expect(userTimeZone()).toBe('Europe/Madrid')
  })

  it('Bogota 21:00 stays same day (UTC is next day)', () => {
    const d = new Date('2026-03-11T02:00:00Z') // 21:00 del 10 en Bogotá
    expect(toISODateInTz(d, 'America/Bogota')).toBe('2026-03-10')
  })

  it('Madrid is ahead of UTC late in the day', () => {
    const d = new Date('2026-03-10T23:30:00Z')
    expect(toISODateInTz(d, 'Europe/Madrid')).toBe('2026-03-11')
  })

  it('todayISO with tz returns a date string', () => {
    expect(todayISO('America/Bogota')).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('shiftDaysISO crosses month boundaries', () => {
    expect(shiftDaysISO('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftDaysISO('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('monthRangeISO handles month ends', () => {
    expect(monthRangeISO(2026, 2)).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(monthRangeISO(2028, 2).end).toBe('2028-02-29')
    expect(monthRangeISO(2026, 12).end).toBe('2026-12-31')
  })

  it('monthRangeISO defaults to current month in tz', () => {
    const { start, end } = monthRangeISO(undefined, undefined, 'America/Bogota')
    expect(start).toMatch(/-01$/)
    expect(end >= start).toBe(true)
  })
})
