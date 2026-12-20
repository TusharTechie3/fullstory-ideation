import { Recording, type WireRecord } from '@perceptra/player'
import { interpretSearch } from '@/lib/sessionSearch'
import type { SessionDetail, SessionQuery, SessionSummary } from '../types'
import { buildRecording, SCENARIOS, type ScenarioId } from './replay/scenarios'
import realSessionJsonl from './data/real-android-session.jsonl?raw'

const REAL_ID = '52eb26eb'

interface SessionSeed extends SessionSummary {
  scenario?: ScenarioId
  pace: number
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

const CITIES = ['Mumbai', 'Pune', 'Delhi', 'Bengaluru', 'Chennai', 'Hyderabad', 'Kolkata', 'Jaipur', 'Ahmedabad', 'Lucknow', 'Indore', 'Kochi']
const ANDROID = ['Galaxy A14 · Android 13', 'Redmi Note 12 · Android 13', 'Pixel 7a · Android 14', 'Galaxy M34 · Android 14', 'Vivo Y56 · Android 13', 'Moto G54 · Android 10', 'OnePlus Nord CE3 · Android 14', 'Realme 11 · Android 13']
const IOS = ['iPhone 14 · iOS 18', 'iPhone 13 · iOS 17', 'iPhone 15 Pro · iOS 18', 'iPhone SE · iOS 17', 'iPhone 12 · iOS 18']

function ago(min: number): string {
  if (min < 60) return `${min} min ago`
  if (min < 60 * 24) return `${Math.floor(min / 60)} h ago`
  return `${Math.floor(min / 1440)} d ago`
}

function durationOf(scenario: ScenarioId, pace: number): number {
  const rec = new Recording(buildRecording(SCENARIOS[scenario], 0, pace, 'probe'))
  return Math.round(rec.duration / 1000)
}

function seedFor(id: string, scenario: ScenarioId, rnd: () => number, minutesAgo: number, fixed: Partial<SessionSummary> = {}): SessionSeed {
  const s = SCENARIOS[scenario]
  const platform: 'android' | 'ios' = scenario === 'kyc-pan-error' || scenario === 'statement-crash' || rnd() < 0.65 ? 'android' : 'ios'
  const devices = platform === 'android' ? ANDROID : IOS
  let device = devices[Math.floor(rnd() * devices.length)]
  if (scenario === 'kyc-pan-error' && !device.includes('13')) device = 'Galaxy A14 · Android 13'
  if (scenario === 'statement-crash') device = 'Moto G54 · Android 10'
  const pace = 0.85 + rnd() * 0.4
  const isNewUser = scenario === 'kyc-pan-error'
  return {
    id,
    scenario,
    pace,
    user: `${isNewUser ? 'New user' : 'Returning'} · ${CITIES[Math.floor(rnd() * CITIES.length)]}`,
    device,
    platform,
    appVersion: rnd() < 0.85 ? 'v5.3' : 'v5.2',
    durationSec: durationOf(scenario, pace),
    screens: s.screens,
    signals: s.signals,
    reason: s.reason,
    startedAgo: ago(minutesAgo),
    startedMinutesAgo: minutesAgo,
    relevance: Math.min(0.99, s.relevance - rnd() * 0.08),
    insightId: s.insightId,
    isNewUser,
    ...fixed,
  }
}

let cache: SessionSeed[] | null = null

function allSessions(): SessionSeed[] {
  if (cache) return cache
  const rnd = mulberry32(7)
  const list: SessionSeed[] = [
    {
      id: REAL_ID, pace: 1, user: 'Real device recording', device: 'Pixel 8 · Android 15 (emulator)', platform: 'android', appVersion: 'PoC',
      durationSec: 18, screens: ['login', 'dashboard'], signals: [], reason: 'Captured live by the Perceptra Android SDK',
      startedAgo: 'PoC', startedMinutesAgo: 0, relevance: 0.99, realRecording: true,
    },
    seedFor('a91f3c02', 'kyc-pan-error', rnd, 12, { user: 'New user · Pune', device: 'Galaxy A14 · Android 13', appVersion: 'v5.3' }),
    seedFor('7c22e910', 'pay-rage', rnd, 38, { user: 'Returning · Delhi', device: 'Redmi Note 12 · Android 13', platform: 'android', appVersion: 'v5.3' }),
    seedFor('e4b81d77', 'autopay-success', rnd, 64, { user: 'Returning · Bengaluru', device: 'iPhone 14 · iOS 18', platform: 'ios', appVersion: 'v5.3' }),
    seedFor('3d09aa51', 'statement-crash', rnd, 125, { user: 'Returning · Chennai', appVersion: 'v5.2' }),
  ]
  const mix: ScenarioId[] = ['kyc-pan-error', 'pay-rage', 'autopay-success', 'statement-crash']
  const weights = [0.38, 0.27, 0.22, 0.13]
  let minutes = 140
  for (let i = 0; i < 44; i++) {
    let r = rnd()
    const idx = weights.findIndex(w => (r -= w) < 0)
    minutes += Math.floor(8 + rnd() * 70)
    const id = Math.floor(rnd() * 0xffffffff).toString(16).padStart(8, '0')
    list.push(seedFor(id, mix[idx < 0 ? 0 : idx], rnd, minutes))
  }
  cache = list
  return list
}

export function listSessions(q: SessionQuery): SessionSummary[] {
  const { query: parsed, terms } = interpretSearch(q.text ?? '')
  const platform = q.platform && q.platform !== 'all' ? q.platform : parsed.platform
  const signals = [...(q.signals ?? []), ...(parsed.signals ?? [])]
  const newUsers = q.newUsers || parsed.newUsers
  const realOnly = q.realOnly || parsed.realOnly

  let list = allSessions().filter(s => {
    if (platform && platform !== 'all' && s.platform !== platform) return false
    if (signals.length && !signals.every(sig => s.signals.includes(sig))) return false
    if (q.insightId && s.insightId !== q.insightId) return false
    if (newUsers && !s.isNewUser) return false
    if (realOnly && !s.realRecording) return false
    const hay = `${s.reason} ${s.screens.join(' ')} ${s.user} ${s.device} ${s.appVersion}`.toLowerCase()
    return terms.every(t => hay.includes(t))
  })

  const sort = q.sort ?? 'relevance'
  list = [...list].sort((a, b) =>
    sort === 'newest' ? (a.startedMinutesAgo ?? 0) - (b.startedMinutesAgo ?? 0)
      : sort === 'longest' ? b.durationSec - a.durationSec
        : (b.relevance ?? 0) - (a.relevance ?? 0),
  )
  return list.map(({ scenario: _s, pace: _p, ...summary }) => summary)
}

export async function getSession(id: string): Promise<SessionDetail | null> {
  const seed = allSessions().find(s => s.id === id)
  if (!seed) return null
  const { scenario, pace, ...summary } = seed

  const user = [
    { label: 'User', value: seed.realRecording ? 'Test user' : `${seed.isNewUser ? 'New' : 'Returning'} customer (ID hashed on device)` },
    { label: 'Location', value: seed.user.split('· ')[1] ?? 'India' },
    { label: 'Device', value: seed.device },
    { label: 'Platform', value: seed.platform === 'ios' ? 'iOS' : 'Android' },
    { label: 'App version', value: seed.appVersion },
    { label: 'Network', value: seed.scenario === 'pay-rage' ? '4G (slow, 1.2 Mbps)' : 'Wi-Fi' },
    { label: 'Sessions to date', value: seed.isNewUser ? '1' : String(12 + (seed.id.charCodeAt(0) % 40)) },
    { label: 'Consent', value: 'Granted · analytics + replay' },
  ]

  if (!scenario) {
    const records = realSessionJsonl.split('\n').filter(l => l.trim()).map(l => JSON.parse(l) as WireRecord)
    return {
      summary,
      records,
      user,
      aiSummary:
        'Recorded on a real Android device by the Perceptra SDK. The user typed a phone number and PIN (both masked on device — the PIN field is fully blocked), logged in, and scrolled through recent transactions. No friction detected.',
    }
  }

  const start = Date.now() - (seed.startedMinutesAgo ?? 0) * 60_000
  return { summary, records: buildRecording(SCENARIOS[scenario], start, pace, id), aiSummary: SCENARIOS[scenario].aiSummary, user }
}
