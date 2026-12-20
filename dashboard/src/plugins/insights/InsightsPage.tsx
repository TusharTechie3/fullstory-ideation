import { ArrowRight, Brain, Clock, PlayCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Severity } from '@/api/types'
import { useInsights } from '@/api/hooks'
import { Sparkline } from '@/components/charts/Sparkline'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useFilters } from '@/lib/filters'
import { cn } from '@/lib/utils'
import { fmtMetric, SEVERITY } from './severity'

const TABS: { key: Severity | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'critical', label: 'Critical' },
  { key: 'warning', label: 'Needs attention' },
  { key: 'positive', label: 'Opportunities' },
  { key: 'info', label: 'FYI' },
]

export function InsightsPage() {
  const { filters } = useFilters()
  const { data } = useInsights(filters)
  const [tab, setTab] = useState<Severity | 'all'>('all')
  const list = data?.filter(i => tab === 'all' || i.severity === tab)

  return (
    <div className="mx-auto max-w-[1200px] space-y-5 p-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Insights</h1>
        <p className="mt-0.5 text-sm text-muted">Perceptra continuously compares how users behave and tells you what matters — ranked by business impact.</p>
      </div>

      <Card className="flex flex-wrap items-center gap-x-8 gap-y-3 bg-gradient-to-r from-indigo-500/[0.06] to-purple-500/[0.06] px-5 py-4">
        <span className="flex items-center gap-2.5 text-sm font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 text-white"><Brain className="size-4" /></span>
          How these were found
        </span>
        {[
          ['1.8M', 'sessions analysed'],
          ['412', 'behaviours compared'],
          ['4', 'statistically significant findings'],
          ['0', 'personal data used'],
        ].map(([v, l]) => (
          <span key={l} className="text-sm"><b className="tabular">{v}</b> <span className="text-muted">{l}</span></span>
        ))}
      </Card>

      <div className="flex gap-1 border-b border-line">
        {TABS.map(t => {
          const count = t.key === 'all' ? data?.length : data?.filter(i => i.severity === t.key).length
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn('relative px-3 pb-2.5 text-[13px] font-medium', tab === t.key ? 'text-fg' : 'text-muted hover:text-fg')}
            >
              {t.label}
              <span className="ml-1.5 rounded bg-subtle px-1 text-[10px] text-muted">{count ?? '–'}</span>
              {tab === t.key && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-indigo-600" />}
            </button>
          )
        })}
      </div>

      <div className="space-y-3">
        {!list
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)
          : list.map(i => {
              const s = SEVERITY[i.severity]
              const Icon = s.icon
              return (
                <Link key={i.id} to={`/insights/${i.id}`} className="block">
                  <Card className={cn('group flex gap-5 border-l-4 p-5 transition-shadow hover:shadow-md', s.ring)}>
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', s.iconBg)}><Icon className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={s.tone}>{s.label}</Badge>
                        {i.tags.map(t => <Badge key={t}>{t}</Badge>)}
                        <span className="flex items-center gap-1 text-[11px] text-muted"><Clock className="size-3" /> Detected {i.detectedAgo}</span>
                      </div>
                      <h2 className="mt-2 text-[15px] font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">{i.title}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{i.summary}</p>
                      <div className="mt-3 flex items-center gap-4 text-xs">
                        <span className="font-semibold" style={{ color: s.chart }}>{i.impact}</span>
                        <span className="flex items-center gap-1 text-muted"><PlayCircle className="size-3.5" /> {i.evidenceSessions} evidence sessions</span>
                      </div>
                    </div>
                    <div className="hidden w-56 shrink-0 flex-col justify-between sm:flex">
                      <div className="text-right text-[11px] text-muted">{i.metric.label}</div>
                      <div className="text-right text-sm font-semibold tabular">
                        <span className="font-normal text-muted">{fmtMetric(i.metric.before, i.metric.format)}</span>
                        <ArrowRight className="mx-1 inline size-3.5 text-muted" />
                        <span style={{ color: s.chart }}>{fmtMetric(i.metric.after, i.metric.format)}</span>
                      </div>
                      <Sparkline data={i.trend.map(p => p.value)} color={s.chart} />
                    </div>
                  </Card>
                </Link>
              )
            })}
      </div>
    </div>
  )
}
