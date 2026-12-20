import { fmtCompact, fmtDate, fmtNumber, fmtPercent } from '@/lib/utils'
import type { Filters, HomeData, Kpi } from '../types'
import { dataset, pick, RELEASE, releaseDate, type DayMetrics } from './dataset'

const SEGMENT_SHARE = { all: 1, new: 0.11, returning: 0.89 } as const

const sum = (days: DayMetrics[], key: keyof DayMetrics) => days.reduce((acc, d) => acc + d[key], 0)
const rate = (days: DayMetrics[], num: keyof DayMetrics, den: keyof DayMetrics) => sum(days, num) / sum(days, den)

export function buildHome(f: Filters): HomeData {
  const all = dataset()
  const share = SEGMENT_SHARE[f.segment]
  const current = all.slice(-f.rangeDays)
  const previous = all.slice(-2 * f.rangeDays, -f.rangeDays)
  const cur = current.map(d => pick(d, f.platform))
  const prev = previous.map(d => pick(d, f.platform))

  const relative = (a: number, b: number) => (a - b) / b
  const avgUsers = (sum(cur, 'users') / cur.length) * share
  const prevAvgUsers = (sum(prev, 'users') / prev.length) * share
  const kyc = rate(cur, 'kycDone', 'kycStarted')
  const prevKyc = rate(prev, 'kycDone', 'kycStarted')
  const frustrated = rate(cur, 'frustratedSessions', 'sessions')
  const prevFrustrated = rate(prev, 'frustratedSessions', 'sessions')
  const crashFree = 1 - rate(cur, 'crashedSessions', 'sessions')
  const prevCrashFree = 1 - rate(prev, 'crashedSessions', 'sessions')

  const kpis: Kpi[] = [
    {
      key: 'dau', label: 'Daily active users', value: avgUsers, format: 'compact',
      delta: relative(avgUsers, prevAvgUsers), deltaKind: 'relative', goodWhenUp: true,
      series: cur.map(d => d.users * share), hint: 'Average unique users per day in the selected period',
    },
    {
      key: 'sessions', label: 'Sessions', value: sum(cur, 'sessions') * share, format: 'compact',
      delta: relative(sum(cur, 'sessions'), sum(prev, 'sessions')), deltaKind: 'relative', goodWhenUp: true,
      series: cur.map(d => d.sessions * share), hint: 'Total app sessions in the selected period',
    },
    {
      key: 'kyc', label: 'KYC completion', value: kyc, format: 'percent',
      delta: relative(kyc, prevKyc), deltaKind: 'relative', goodWhenUp: true,
      series: cur.map(d => d.kycDone / d.kycStarted), hint: 'Users who completed KYC ÷ users who started it',
    },
    {
      key: 'frustration', label: 'Frustrated sessions', value: frustrated, format: 'percent',
      delta: frustrated - prevFrustrated, deltaKind: 'points', goodWhenUp: false,
      series: cur.map(d => d.frustratedSessions / d.sessions), hint: 'Sessions with rage, dead or error taps',
    },
    {
      key: 'crashfree', label: 'Crash-free sessions', value: crashFree, format: 'percent',
      delta: crashFree - prevCrashFree, deltaKind: 'points', goodWhenUp: true,
      series: cur.map(d => 1 - d.crashedSessions / d.sessions), hint: 'Sessions that ended without a crash or ANR',
    },
  ]

  // Insight impact: KYC completions lost per week vs the pre-release rate
  const before = all.filter(d => !d.afterRelease).slice(-14).map(d => pick(d, f.platform))
  const after = all.filter(d => d.afterRelease).map(d => pick(d, f.platform))
  const preRate = rate(before, 'kycDone', 'kycStarted')
  const postRate = rate(after, 'kycDone', 'kycStarted')
  const weeklyStarts = (sum(after, 'kycStarted') / after.length) * 7
  const lostPerWeek = Math.max(0, weeklyStarts * (preRate - postRate))
  const kycDrop = relative(postRate, preRate)

  const funnelDays = cur
  const funnel = {
    name: 'New user onboarding',
    steps: [
      { label: 'App opened', users: sum(funnelDays, 'newUsers') },
      { label: 'Logged in', users: sum(funnelDays, 'loggedIn') },
      { label: 'KYC started', users: sum(funnelDays, 'kycStarted') },
      { label: 'PAN verified', users: sum(funnelDays, 'panVerified') },
      { label: 'KYC completed', users: sum(funnelDays, 'kycDone') },
    ],
  }

  const scale = (sum(cur, 'users') / cur.length / 48000) * (f.rangeDays / 7) * share
  const sessionsTotal = sum(cur, 'sessions') * share
  const recorded = sessionsTotal * 0.25

  const brief = [
    `${fmtCompact(avgUsers)} people used PaySure each day across ${fmtCompact(sessionsTotal)} sessions (${signed(relative(sum(cur, 'sessions'), sum(prev, 'sessions')))} vs previous period).`,
    `The biggest problem is KYC: completion fell ${fmtPercent(Math.abs(kycDrop))} since ${RELEASE.version} shipped on ${fmtDate(releaseDate())}. Users on Android 13 repeatedly hit the “Invalid PAN format” error and leave.`,
    `Fixing it could recover about ${fmtNumber(lostPerWeek)} KYC completions every week. Suggested fix: auto-uppercase and auto-space the PAN field.`,
    `Good news: Autopay adoption is up 18% after the new home-screen shortcut, and payments remain healthy.`,
  ]

  return {
    generatedAt: new Date().toISOString(),
    kpis,
    daily: current.map(d => {
      const m = pick(d, f.platform)
      return { date: fmtDate(d.date), users: m.users * share, kycCompletion: m.kycDone / m.kycStarted }
    }),
    release: { version: RELEASE.version, date: fmtDate(releaseDate()) },
    brief,
    insights: [
      {
        id: 'kyc-pan-error',
        severity: lostPerWeek > 1000 ? 'critical' : 'warning',
        title: 'KYC drop-off driven by “Invalid PAN format” error',
        summary: '41% of users who abandoned KYC saw this error 2+ times, versus 6% of users who completed it — 6.8× more likely.',
        impact: `~${fmtNumber(lostPerWeek)} lost KYC completions / week`,
        tags: ['Android 13', RELEASE.version, 'kyc/pan'],
        evidenceSessions: 214,
      },
      {
        id: 'pay-now-rage',
        severity: 'warning',
        title: 'Rage taps on “Pay now” while bank PIN screen loads',
        summary: 'The PIN screen takes 2.8s to appear on slow networks; users tap “Pay now” repeatedly. Payment success is 9% lower in these sessions.',
        impact: `${fmtCompact(2300 * scale)} users affected`,
        tags: ['upi/confirm', 'slow network'],
        evidenceSessions: 96,
      },
      {
        id: 'autopay-adoption',
        severity: 'positive',
        title: 'Autopay adoption up 18% after home-screen shortcut',
        summary: `Users who set up Autopay in their first week retain 2.1× better at day 30.`,
        impact: `+${fmtCompact(860 * scale)} new Autopay users`,
        tags: [RELEASE.version, 'home'],
        evidenceSessions: 40,
      },
      {
        id: 'statement-500',
        severity: 'info',
        title: 'Statement PDF download fails on Android 10',
        summary: 'GET /statements/{id}/pdf returns HTTP 500 for 14% of Android 10 requests since Tuesday.',
        impact: `${fmtCompact(410 * scale)} users affected`,
        tags: ['Android 10', 'statements'],
        evidenceSessions: 31,
      },
    ],
    funnel,
    features: [
      { name: 'Check balance', screen: 'home', usersPct: 0.62, trend: 0.01 },
      { name: 'UPI payment', screen: 'upi/pay', usersPct: 0.48, trend: 0.03 },
      { name: 'Mini statement', screen: 'accounts', usersPct: 0.21, trend: -0.02 },
      { name: 'Bill payments', screen: 'bills', usersPct: 0.17, trend: 0.04 },
      { name: 'Autopay setup', screen: 'autopay', usersPct: 0.12, trend: 0.18 },
      { name: 'Credit score', screen: 'credit', usersPct: 0.09, trend: -0.05 },
    ],
    hotspots: [
      { element: 'Verify PAN', screen: 'kyc/pan', signal: 'rage', users: 2310 * scale, trend: 2.4 },
      { element: 'Pay now', screen: 'upi/confirm', signal: 'rage', users: 1140 * scale, trend: 0.3 },
      { element: 'Download statement', screen: 'statements', signal: 'error', users: 620 * scale, trend: 1.1 },
      { element: 'Offer banner', screen: 'home', signal: 'dead', users: 540 * scale, trend: -0.1 },
    ],
    sessions: [
      {
        id: '52eb26eb', user: 'Real device recording', device: 'Pixel 8 (emulator)', platform: 'android', appVersion: 'PoC',
        durationSec: 18, screens: ['login', 'dashboard'], signals: [], reason: 'Captured by the Perceptra Android SDK', startedAgo: 'PoC', realRecording: true,
      },
      {
        id: 'a91f3c02', user: 'New user · Pune', device: 'Galaxy A14 · Android 13', platform: 'android', appVersion: 'v5.3',
        durationSec: 252, screens: ['login', 'kyc/start', 'kyc/pan', 'help', 'kyc/pan'], signals: ['error', 'rage'], reason: 'PAN error ×3, then abandoned KYC', startedAgo: '12 min ago',
      },
      {
        id: '7c22e910', user: 'Returning · Delhi', device: 'Redmi Note 12 · Android 13', platform: 'android', appVersion: 'v5.3',
        durationSec: 96, screens: ['home', 'upi/pay', 'upi/confirm'], signals: ['rage'], reason: 'Rage-tapped “Pay now” 5×', startedAgo: '38 min ago',
      },
      {
        id: 'e4b81d77', user: 'Returning · Bengaluru', device: 'iPhone 14 · iOS 18', platform: 'ios', appVersion: 'v5.3',
        durationSec: 140, screens: ['home', 'autopay', 'autopay/confirm'], signals: [], reason: 'Completed Autopay setup in 2 min', startedAgo: '1 h ago',
      },
      {
        id: '3d09aa51', user: 'Returning · Chennai', device: 'Moto G54 · Android 10', platform: 'android', appVersion: 'v5.2',
        durationSec: 74, screens: ['home', 'statements'], signals: ['error', 'crash'], reason: 'Statement download failed, app crashed', startedAgo: '2 h ago',
      },
    ].filter(s => f.platform === 'all' || s.platform === f.platform) as HomeData['sessions'],
    privacy: {
      sessionsRecorded: recorded,
      fieldsMasked: recorded * 46,
      elementsBlocked: recorded * 3.1,
      piiStored: 0,
      region: 'India (Mumbai)',
      retentionDays: 30,
    },
  }
}

function signed(r: number) {
  return `${r >= 0 ? '+' : '−'}${fmtPercent(Math.abs(r))}`
}
