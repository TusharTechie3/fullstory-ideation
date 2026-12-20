import { ArrowUpRight, CircleCheck, Info, Play, Sparkles, Ticket, TriangleAlert, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { useToast } from '@/components/ui/toast'
import type { Insight, Severity } from '@/api/types'
import { cn } from '@/lib/utils'

const SEVERITY: Record<Severity, { label: string; icon: typeof Zap; ring: string; iconBg: string; tone: 'red' | 'amber' | 'green' | 'blue' }> = {
  critical: { label: 'Critical', icon: Zap, ring: 'border-l-red-500', iconBg: 'bg-red-500/10 text-red-600 dark:text-red-400', tone: 'red' },
  warning: { label: 'Needs attention', icon: TriangleAlert, ring: 'border-l-amber-500', iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', tone: 'amber' },
  positive: { label: 'Opportunity', icon: CircleCheck, ring: 'border-l-emerald-500', iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', tone: 'green' },
  info: { label: 'FYI', icon: Info, ring: 'border-l-sky-500', iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400', tone: 'blue' },
}

function PrimaryInsight({ insight }: { insight: Insight }) {
  const toast = useToast()
  const s = SEVERITY[insight.severity]
  const Icon = s.icon
  return (
    <div className={cn('rounded-xl border border-l-4 border-line p-4', s.ring)}>
      <div className="flex items-start gap-3">
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', s.iconBg)}>
          <Icon className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={s.tone}>{s.label}</Badge>
            {insight.tags.map(t => <Badge key={t}>{t}</Badge>)}
          </div>
          <h4 className="mt-2 text-[15px] font-semibold">{insight.title}</h4>
          <p className="mt-1 text-sm text-muted">{insight.summary}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-500/5 px-2.5 py-1 text-sm font-semibold text-red-600 dark:text-red-400">
            {insight.impact}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/sessions?insight=${insight.id}`}>
              <Button variant="primary"><Play className="size-3.5" /> Watch {insight.evidenceSessions} sessions</Button>
            </Link>
            <Link to={`/insights/${insight.id}`}><Button>See why</Button></Link>
            <Button variant="ghost" onClick={() => toast('Jira issue PAY-1432 created with replay links')}><Ticket className="size-3.5" /> Create Jira issue</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function SmallInsight({ insight }: { insight: Insight }) {
  const s = SEVERITY[insight.severity]
  const Icon = s.icon
  return (
    <Link to={`/insights/${insight.id}`} className={cn('group block rounded-xl border border-l-4 border-line p-3.5 transition-colors hover:bg-subtle', s.ring)}>
      <div className="flex items-center gap-2">
        <span className={cn('grid size-6 place-items-center rounded-md', s.iconBg)}>
          <Icon className="size-3.5" />
        </span>
        <span className="text-[11px] font-medium text-muted">{s.label}</span>
        <ArrowUpRight className="ml-auto size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      <h4 className="mt-2 text-[13px] leading-snug font-semibold">{insight.title}</h4>
      <p className="mt-1.5 text-xs font-medium text-muted">{insight.impact}</p>
    </Link>
  )
}

export function InsightsCard({ insights }: { insights: Insight[] }) {
  const [first, ...rest] = insights
  return (
    <Card>
      <CardHeader
        title="Top insights"
        subtitle="Ranked by business impact · updated hourly"
        icon={<Sparkles className="size-4 text-indigo-500" />}
        action={<Link to="/insights" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">See all →</Link>}
      />
      <div className="space-y-3 px-5 pb-5">
        {first && <PrimaryInsight insight={first} />}
        <div className="grid gap-3 sm:grid-cols-3">
          {rest.map(i => <SmallInsight key={i.id} insight={i} />)}
        </div>
      </div>
    </Card>
  )
}
