import { CircleCheck, Info, TriangleAlert, Zap } from 'lucide-react'
import type { Severity } from '@/api/types'

export const SEVERITY: Record<Severity, { label: string; icon: typeof Zap; ring: string; iconBg: string; tone: 'red' | 'amber' | 'green' | 'blue'; chart: string }> = {
  critical: { label: 'Critical', icon: Zap, ring: 'border-l-red-500', iconBg: 'bg-red-500/10 text-red-600 dark:text-red-400', tone: 'red', chart: '#ef4444' },
  warning: { label: 'Needs attention', icon: TriangleAlert, ring: 'border-l-amber-500', iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', tone: 'amber', chart: '#f59e0b' },
  positive: { label: 'Opportunity', icon: CircleCheck, ring: 'border-l-emerald-500', iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', tone: 'green', chart: '#10b981' },
  info: { label: 'FYI', icon: Info, ring: 'border-l-sky-500', iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400', tone: 'blue', chart: '#0ea5e9' },
}

export function fmtMetric(v: number, format: 'percent' | 'ms' | 'count'): string {
  if (format === 'percent') return `${(v * 100).toFixed(1)}%`
  if (format === 'ms') return `${(v / 1000).toFixed(1)} s`
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
}
