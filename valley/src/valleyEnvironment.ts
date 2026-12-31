export const WEATHER_MODES = ['normal', 'rainy', 'winter'] as const
export const VALLEY_TIMES = ['day', 'night'] as const
export type ValleyWeather = typeof WEATHER_MODES[number]
export type ValleyTime = typeof VALLEY_TIMES[number]
