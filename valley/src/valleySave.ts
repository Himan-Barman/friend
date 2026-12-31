import { DESTINATIONS, type RoomId } from './valleyMap'
import { VALLEY_TIMES, WEATHER_MODES, type ValleyTime, type ValleyWeather } from './valleyEnvironment'

const KEY = 'bestiepass_valley_exploration_v1'
export const QUALITY = ['auto', 'low', 'medium', 'high', 'ultra'] as const
export type Quality = typeof QUALITY[number]

export interface ValleySave {
  visited: RoomId[]
  metGuide: boolean
  signedRulebook: boolean
  quality: Quality
  sensitivity: number
  thumbstick: boolean
  waterVolume: number
  waterMuted: boolean
  vehicleVolume: number
  vehicleMuted: boolean
  musicVolume: number
  musicMuted: boolean
  weather: ValleyWeather
  timeOfDay: ValleyTime
}

export function readValleySave(): ValleySave {
  const defaults: ValleySave = {
    visited: [], metGuide: false, signedRulebook: false, quality: 'auto', sensitivity: 1, thumbstick: false,
    waterVolume: .72, waterMuted: false, vehicleVolume: .58, vehicleMuted: false, musicVolume: .42, musicMuted: false, weather: 'normal', timeOfDay: 'day',
  }
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!value || typeof value !== 'object') return defaults
    return {
      visited: DESTINATIONS.filter(({ id }) => Array.isArray(value.visited) && value.visited.includes(id)).map(({ id }) => id),
      metGuide: value.metGuide === true,
      signedRulebook: value.signedRulebook === true,
      quality: QUALITY.find((quality) => quality === value.quality) ?? 'auto',
      sensitivity: Number.isFinite(value.sensitivity) ? Math.max(.55, Math.min(1.65, value.sensitivity)) : 1,
      thumbstick: value.thumbstick === true,
      waterVolume: Number.isFinite(value.waterVolume) ? Math.max(0, Math.min(1, value.waterVolume)) : defaults.waterVolume,
      waterMuted: value.waterMuted === true,
      vehicleVolume: Number.isFinite(value.vehicleVolume) ? Math.max(0, Math.min(1, value.vehicleVolume)) : defaults.vehicleVolume,
      vehicleMuted: value.vehicleMuted === true,
      musicVolume: Number.isFinite(value.musicVolume) ? Math.max(0, Math.min(1, value.musicVolume)) : defaults.musicVolume,
      musicMuted: value.musicMuted === true,
      weather: WEATHER_MODES.find((weather) => weather === value.weather) ?? defaults.weather,
      timeOfDay: VALLEY_TIMES.find((time) => time === value.timeOfDay) ?? defaults.timeOfDay,
    }
  } catch {
    return defaults
  }
}

export function writeValleySave(value: ValleySave) {
  try { localStorage.setItem(KEY, JSON.stringify(value)) } catch { /* Play can continue without storage. */ }
}
