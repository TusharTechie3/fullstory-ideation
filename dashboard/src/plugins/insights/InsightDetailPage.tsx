import { ArrowLeft, BellPlus, Bot, CircleCheck, Lightbulb, Play, Share2, Ticket, Users, Target, ShieldCheck } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useInsight, useSessions } from '@/api/hooks'
import { EChart, useChartColors } from '@/components/charts/EChart'
import { SessionThumb } from '@/components/replay/SessionThumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { useFilters } from '@/lib/filters'
import { cn, fmtCompact, fmtPercent } from '@/lib/utils'
import { fmtMetric, SEVERITY } from './severity'

export function InsightDetailPage() {
  const { id = '' } = useParams()
  const { filters } = useFilters()
  const { data: insight } = useInsight(id, filters)
  const { data: evidence } = useSessions({ insightId: id, sort: 'relevance' })
  const [resolved, setResolved] = useState(false)
  const toast = useToast()
  const c = useChartColors()

  const driverOption = useMemo(() => {
    if (!insight) return null
    const items = [...insight.drivers.items].reverse()
    return {
      grid: { left: 8, right: 40, top: 28, bottom: 0, containLabel: true },
      legend: { top: 0, right: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, textStyle: { color: c.text, fontSize: 11 } },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: c.tooltipBg, borderColor: c.tooltipBorder, textStyle: { color: c.tooltipText, fontSize: 12 }, valueFormatter: (v: number) => `${Math.round(v * 100)}%` },
      xAxis: { type: 'value', max: 1, splitLine: { lineStyle: { color: c.grid } }, axisLabel: { color: c.text, fontSize: 11, formatter: (v: number) => `${v * 100}%` } },
      yAxis: { type: 'category', data: items.map(d => d.label), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: c.text, fontSize: 12, width: 210, overflow: 'truncate' } },
      series: [
        { name: insight.drivers.baselineLabel, type: 'bar', data: items.map(d => d.baseline), itemStyle: { color: '#cbd5e1', borderRadius: [0, 4, 4, 0] }, barGap: '20%', barWidth: 10 },
        {
          name: insight.drivers.affectedLabel, type: 'bar', data: items.map(d => d.affected), barWidth: 10,
          itemStyle: { color: SEVERITY[insight.severity].chart, borderRadius: [0, 4, 4, 0] },
          label: { show: true, position: 'right', color: c.text, fontSize: 11, formatter: (p: { dataIndex: number }) => { const d = items[p.dataIndex]; return d.baseline ? `${(d.affected / d.baseline).toFixed(1)}×` : 'new' } },
        },
      ],
    }
  }, [insight, c])

  const trendOption = useMemo(() => {
    if (!insight) return null
    const color = SEVERITY[insight.severity].chart
    return {
      grid: { left: 8, right: 12, top: 28, bottom: 4, containLabel: true },
      tooltip: { trigger: 'axis', backgroundColor: c.tooltipBg, borderColor: c.tooltipBorder, textStyle: { color: c.tooltipText, fontSize: 12 }, valueFormatter: (v: number) => fmtMetric(v, insight.metric.format) },
      xAxis: { type: 'category', boundaryGap: false, data: insight.trend.map(p => p.date), axisLine: { lineStyle: { color: c.grid } }, axisTick: { show: false }, axisLabel: { color: c.text, fontSize: 11 } },
      yAxis: { type: 'value', scale: true, splitLine: { lineStyle: { color: c.grid } }, axisLabel: { color: c.text, fontSize: 11, formatter: (v: number) => fmtMetric(v, insight.metric.format) } },
      series: [{
        name: insight.metric.label, type: 'line', smooth: true, showSymbol: false, data: insight.trend.map(p => p.value),
        lineStyle: { width: 2.5, color }, itemStyle: { color },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: `${color}33` }, { offset: 1, color: `${color}00` }] } },
        markLine: insight.releaseDate ? {
          symbol: 'none', silent: true, lineStyle: { color: c.danger, type: 'dashed' },
          label: { formatter: 'v5.3 released', color: c.danger, fontSize: 11, position: 'end' }, data: [{ xAxis: insight.releaseDate }],
        } : undefined,
      }],
    }
  }, [insight, c])

  if (!insight) {
    return <div className="mx-auto max-w-[1200px] space-y-4 p-6"><Skeleton className="h-40 rounded-xl" /><Skeleton className="h-80 rounded-xl" /></div>
  }

  const s = SEVERITY[insight.severity]
  const Icon = s.icon
  const delta = insight.metric.after / insight.metric.before - 1
  const [impactValue, ...impactRest] = insight.impact.replace(/^~/, '').split(' ')

  return (
    <div className="mx-auto max-w-[1200px] space-y-5 p-6">
      <Link to="/insights" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-fg"><ArrowLeft className="size-3.5" /> All insights</Link>

      <Card className={cn('border-l-4 p-6', s.ring)}>
        <div className="flex flex-wrap items-start gap-5">
          <span className={cn('grid size-12 shrink-0 place-items-center rounded-2xl', s.iconBg)}><Icon className="size-6" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={resolved ? 'green' : s.tone}>{resolved ? 'Resolved' : s.label}</Badge>
              {insight.tags.map(t => <Badge key={t}>{t}</Badge>)}
              <span className="text-[11px] text-muted">Detected {insight.detectedAgo}</span>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">{insight.title}</h1>
            <p className="mt-1.5 max-w-3xl text-[15px] text-muted">{insight.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/sessions?insight=${insight.id}`}><Button variant="primary"><Play className="size-3.5" fill="currentColor" /> Watch {insight.evidenceSessions} sessions</Button></Link>
              <Button onClick={() => toast('Jira issue PAY-1433 created with evidence and replays')}><Ticket className="size-3.5" /> Create Jira issue</Button>
              <Button onClick={() => toast('Alert created — we’ll notify #payments-squad if this worsens')}><BellPlus className="size-3.5" /> Set alert</Button>
              <Button onClick={() => toast('Shareable link copied')}><Share2 className="size-3.5" /> Share</Button>
              <Button variant="ghost" onClick={() => { setResolved(r => !r); toast(resolved ? 'Re-opened' : 'Marked resolved — we’ll track recovery') }}>
                <CircleCheck className="size-3.5" /> {resolved ? 'Re-open' : 'Mark resolved'}
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={<Target className="size-4" />} label="Business impact" value={impactValue} sub={impactRest.join(' ')} tone={s.chart} />
          <Stat icon={<Users className="size-4" />} label="Users affected" value={fmtCompact(insight.affectedUsers)} />
          <Stat
            icon={<Lightbulb className="size-4" />}
            label={insight.metric.label}
            value={`${fmtMetric(insight.metric.before, insight.metric.format)} → ${fmtMetric(insight.metric.after, insight.metric.format)}`}
            sub={`${delta >= 0 ? '+' : '−'}${fmtPercent(Math.abs(delta))}`}
          />
          <Stat icon={<ShieldCheck className="size-4" />} label="Confidence" value={insight.confidence.split(' (')[0]} sub={insight.confidence.match(/\((.*)\)/)?.[1]} />
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Why we think so" subtitle={insight.drivers.title} icon={<Bot className="size-4" />} />
          <div className="px-4 pb-4">{driverOption && <EChart option={driverOption} height={60 + insight.drivers.items.length * 42} />}</div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={insight.metric.label} subtitle="Last 21 days" icon={<Lightbulb className="size-4" />} />
          <div className="px-4 pb-4">{trendOption && <EChart option={trendOption} height={60 + insight.drivers.items.length * 42} />}</div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Where it happens" subtitle="Step with the largest change is highlighted" icon={<Target className="size-4" />} />
          <div className="space-y-2 px-5 pb-5">
            {insight.where.steps.map((st, i) => {
              const top = insight.where.steps[0].users
              return (
                <div key={st.label} className="flex items-center gap-3">
                  <div className="w-28 shrink-0 text-xs font-medium">{st.label}</div>
                  <div className="h-6 flex-1 overflow-hidden rounded-md bg-subtle">
                    <div className={cn('h-full rounded-md', i === insight.where.highlight ? 'bg-gradient-to-r from-red-500 to-rose-400' : 'bg-gradient-to-r from-indigo-500 to-purple-500')} style={{ width: `${(st.users / top) * 100}%` }} />
                  </div>
                  <div className="w-12 text-right text-xs font-semibold tabular">{fmtPercent(st.users / top, 0)}</div>
                </div>
              )
            })}
            <p className="mt-3 rounded-lg bg-subtle p-3 text-xs leading-relaxed">{insight.where.note}</p>
          </div>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader title="Recommended fixes" subtitle="Suggested by Perceptra AI from the evidence" icon={<Lightbulb className="size-4 text-amber-500" />} />
          <ol className="space-y-3 px-5 pb-5">
            {insight.recommendations.map((r, i) => (
              <li key={r.title} className="flex gap-3 rounded-xl border border-line p-3.5">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{r.title}</span>
                    <Badge tone="green">{r.impact}</Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{r.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Evidence — watch it happen"
          subtitle="Each preview is frozen at the moment the problem occurs. Click to replay."
          icon={<Play className="size-4" />}
          action={<Link to={`/sessions?insight=${insight.id}`} className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">All {insight.evidenceSessions} sessions →</Link>}
        />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-4">
          {evidence?.slice(0, 4).map(sess => (
            <div key={sess.id}>
              <SessionThumb id={sess.id} height={340} />
              <div className="mt-2 truncate text-xs font-medium">{sess.user}</div>
              <div className="truncate text-[11px] text-muted">{sess.device} · {sess.appVersion}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function Stat({ icon, label, value, sub, tone }: { icon: ReactNode; label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-subtle p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">{icon} {label}</div>
      <div className="mt-1.5 text-lg font-semibold tracking-tight tabular" style={tone ? { color: tone } : undefined}>{value}</div>
      {sub && <div className="text-[11px] text-muted">{sub}</div>}
    </div>
  )
}
