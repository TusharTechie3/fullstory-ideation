import type { Platform } from '../types'

/** Deterministic synthetic dataset for the fictional "PaySure Bank" app. */

export const RELEASE = { version: 'v5.3', daysAgo: 9 }
const TOTAL_DAYS = 60

export interface DayMetrics {
  users: number
  sessions: number
  newUsers: number
  loggedIn: number
  kycStarted: number
  panVerified: number
  kycDone: number
  frustratedSessions: number
  crashedSessions: number
}

export interface Day {
  date: Date
  afterRelease: boolean
  android: DayMetrics
  ios: DayMetrics
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The v5.3 release made PAN validation stricter, hurting Android KYC the most
const PROFILE = {
  android: { baseUsers: 33000, panRate: [0.74, 0.58], frustration: [0.051, 0.083], crash: [0.0028, 0.0042] },
  ios: { baseUsers: 15000, panRate: [0.75, 0.72], frustration: [0.049, 0.056], crash: [0.0021, 0.0023] },
} as const

function metricsFor(platform: 'android' | 'ios', dayIndex: number, date: Date, after: boolean, rnd: () => number): DayMetrics {
  const p = PROFILE[platform]
  const k = after ? 1 : 0
  const weekend = date.getDay() === 0 || date.getDay() === 6 ? 0.86 : 1
  const growth = 1 + dayIndex * 0.0035
  const noise = 1 + (rnd() - 0.5) * 0.08

  const users = p.baseUsers * weekend * growth * noise
  const sessions = users * (2.55 + rnd() * 0.15)
  const newUsers = users * 0.11
  const loggedIn = newUsers * 0.86
  const kycStarted = loggedIn * 0.84
  const panVerified = kycStarted * (p.panRate[k] + (rnd() - 0.5) * 0.02)
  const kycDone = panVerified * 0.93
  return {
    users,
    sessions,
    newUsers,
    loggedIn,
    kycStarted,
    panVerified,
    kycDone,
    frustratedSessions: sessions * (p.frustration[k] + (rnd() - 0.5) * 0.004),
    crashedSessions: sessions * p.crash[k],
  }
}

let cache: Day[] | null = null

export function dataset(): Day[] {
  if (cache) return cache
  const rnd = mulberry32(42)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  cache = Array.from({ length: TOTAL_DAYS }, (_, i) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (TOTAL_DAYS - 1 - i))
    const after = TOTAL_DAYS - 1 - i < RELEASE.daysAgo
    return {
      date,
      afterRelease: after,
      android: metricsFor('android', i, date, after, rnd),
      ios: metricsFor('ios', i, date, after, rnd),
    }
  })
  return cache
}

export function pick(day: Day, platform: Platform): DayMetrics {
  if (platform !== 'all') return day[platform]
  const a = day.android
  const b = day.ios
  const sum = {} as DayMetrics
  for (const key of Object.keys(a) as (keyof DayMetrics)[]) sum[key] = a[key] + b[key]
  return sum
}

export function releaseDate(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - (RELEASE.daysAgo - 1))
  return d
}
