export type Platform = 'all' | 'android' | 'ios'
export type Segment = 'all' | 'new' | 'returning'
export type RangeDays = 7 | 14 | 30

export interface Filters {
  platform: Platform
  rangeDays: RangeDays
  segment: Segment
}

export interface Kpi {
  key: string
  label: string
  value: number
  format: 'compact' | 'percent'
  /** relative change for counts, absolute percentage-point change for rates */
  delta: number
  deltaKind: 'relative' | 'points'
  goodWhenUp: boolean
  series: number[]
  hint: string
}

export interface DailyPoint {
  date: string
  users: number
  kycCompletion: number
}

export type Severity = 'critical' | 'warning' | 'positive' | 'info'

export interface Insight {
  id: string
  severity: Severity
  title: string
  summary: string
  impact: string
  tags: string[]
  evidenceSessions: number
}

export interface FunnelStep {
  label: string
  users: number
}

export interface Feature {
  name: string
  screen: string
  usersPct: number
  trend: number
}

export type Signal = 'rage' | 'dead' | 'error' | 'crash'

export interface Hotspot {
  element: string
  screen: string
  signal: Exclude<Signal, 'crash'>
  users: number
  trend: number
}

export interface SessionSummary {
  id: string
  user: string
  device: string
  platform: 'android' | 'ios'
  appVersion: string
  durationSec: number
  screens: string[]
  signals: Signal[]
  reason: string
  startedAgo: string
  realRecording?: boolean
  /** 0–1, how much this session reveals */
  relevance?: number
  startedMinutesAgo?: number
  insightId?: string
  isNewUser?: boolean
}

export interface SessionDetail {
  summary: SessionSummary
  records: import('@perceptra/player').WireRecord[]
  aiSummary: string
  user: { label: string; value: string }[]
}

export interface SessionQuery {
  text?: string
  platform?: Platform
  signals?: Signal[]
  insightId?: string
  newUsers?: boolean
  realOnly?: boolean
  sort?: 'relevance' | 'newest' | 'longest'
}

export interface InsightDriver {
  label: string
  /** share of affected (e.g. dropped) sessions with this trait */
  affected: number
  /** share of baseline (e.g. converted) sessions with this trait */
  baseline: number
}

export interface InsightDetail extends Insight {
  status: 'open' | 'resolved'
  detectedAgo: string
  metric: { label: string; before: number; after: number; format: 'percent' | 'ms' | 'count' }
  affectedUsers: number
  confidence: string
  trend: { date: string; value: number }[]
  releaseDate?: string
  drivers: { title: string; affectedLabel: string; baselineLabel: string; items: InsightDriver[] }
  where: { steps: FunnelStep[]; highlight: number; note: string }
  recommendations: { title: string; detail: string; impact: string }[]
}

export interface PrivacyStats {
  sessionsRecorded: number
  fieldsMasked: number
  elementsBlocked: number
  piiStored: number
  region: string
  retentionDays: number
}

export interface HomeData {
  generatedAt: string
  kpis: Kpi[]
  daily: DailyPoint[]
  release: { version: string; date: string }
  brief: string[]
  insights: Insight[]
  funnel: { name: string; steps: FunnelStep[] }
  features: Feature[]
  hotspots: Hotspot[]
  sessions: SessionSummary[]
  privacy: PrivacyStats
}
