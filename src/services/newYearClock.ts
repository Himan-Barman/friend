// Exact unlock instant: January 1, 2027 at 00:00:00 IST (+05:30)
export const UNLOCK_TARGET_MS = Date.parse('2027-01-01T00:00:00+05:30')

export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
}

export function getCountdownParts(remainingMs: number): CountdownParts {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { days, hours, minutes, seconds }
}

export async function fetchServerNowMs(): Promise<number | null> {
  if (typeof window === 'undefined') return null
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(window.location.pathname || '/', {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    })
    if (!response.ok) return null
    const dateHeader = response.headers.get('date')
    if (!dateHeader) return null
    const parsed = Date.parse(dateHeader)
    return Number.isFinite(parsed) ? parsed : null
  } catch {
    return null
  } finally {
    window.clearTimeout(timeout)
  }
}
