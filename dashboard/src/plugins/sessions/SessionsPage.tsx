import { Apple, ArrowUpDown, Play, Search, Smartphone, Sparkles, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { SessionQuery, Signal } from '@/api/types'
import { useSessions } from '@/api/hooks'
import { interpretSearch } from '@/lib/sessionSearch'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useFilters } from '@/lib/filters'
import { cn, fmtDuration } from '@/lib/utils'
import { SignalBadge } from '@/plugins/home/SignalBadge'

const QUICK: { key: string; label: string; apply: (q: SessionQuery) => SessionQuery }[] = [
  { key: 'rage', label: '😤 Rage taps', apply: q => ({ ...q, signals: [...(q.signals ?? []), 'rage' as Signal] }) },
  { key: 'error', label: '⚠️ Errors', apply: q => ({ ...q, signals: [...(q.signals ?? []), 'error' as Signal] }) },
  { key: 'crash', label: '💥 Crashes', apply: q => ({ ...q, signals: [...(q.signals ?? []), 'crash' as Signal] }) },
  { key: 'new', label: '✨ New users', apply: q => ({ ...q, newUsers: true }) },
  { key: 'real', label: '📱 Real recordings', apply: q => ({ ...q, realOnly: true }) },
]

const INSIGHT_NAMES: Record<string, string> = {
  'kyc-pan-error': 'KYC drop-off driven by “Invalid PAN format” error',
  'pay-now-rage': 'Rage taps on “Pay now”',
  'autopay-adoption': 'Autopay adoption up 18%',
  'statement-500': 'Statement PDF download fails on Android 10',
}

export function SessionsPage() {
  const { filters } = useFilters()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [text, setText] = useState(params.get('q') ?? '')
  const [quick, setQuick] = useState<string[]>([])
  const [sort, setSort] = useState<NonNullable<SessionQuery['sort']>>('relevance')
  const insightId = params.get('insight') ?? undefined

  const query = useMemo(() => {
    let q: SessionQuery = { text, platform: filters.platform, insightId, sort }
    for (const k of quick) q = QUICK.find(x => x.key === k)!.apply(q)
    return q
  }, [text, filters.platform, insightId, sort, quick])

  const { data, isFetching } = useSessions(query)
  const understood = interpretSearch(text)
  const chips = [
    understood.query.platform && (understood.query.platform === 'ios' ? 'iOS' : 'Android'),
    ...(understood.query.signals ?? []).map(s => ({ rage: 'Rage taps', error: 'Errors', crash: 'Crashes', dead: 'Dead taps' })[s]),
    understood.query.newUsers && 'New users',
    understood.query.realOnly && 'Real recordings',
    ...understood.terms.map(t => `“${t}”`),
  ].filter(Boolean) as string[]

  return (
    <div className="mx-auto max-w-[1440px] space-y-4 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Sessions</h1>
          <p className="mt-0.5 text-sm text-muted">Watch what real users experienced — privacy-safe, masked on device.</p>
        </div>
        <Select
          value={sort}
          onChange={setSort}
          icon={<ArrowUpDown className="size-3.5" />}
          options={[
            { value: 'relevance', label: 'Most revealing', description: 'Ranked by frustration, errors and impact' },
            { value: 'newest', label: 'Newest first' },
            { value: 'longest', label: 'Longest first' },
          ]}
        />
      </div>

      <Card className="p-3">
        <div className="flex items-center gap-2.5 rounded-lg border border-line bg-subtle px-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
          <Search className="size-4 text-muted" />
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder='Search in plain words — try “android users with errors in kyc”'
            className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
          {text && <button onClick={() => setText('')} className="text-muted hover:text-fg" aria-label="Clear"><X className="size-4" /></button>}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {QUICK.map(q => (
            <button
              key={q.key}
              onClick={() => setQuick(cur => (cur.includes(q.key) ? cur.filter(k => k !== q.key) : [...cur, q.key]))}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                quick.includes(q.key) ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300' : 'border-line text-muted hover:text-fg',
              )}
            >
              {q.label}
            </button>
          ))}
          {chips.length > 0 && (
            <span className="ml-auto flex items-center gap-1.5 text-xs text-muted">
              <Sparkles className="size-3.5 text-indigo-500" /> Understood as:
              {chips.map(c => <Badge key={c} tone="indigo">{c}</Badge>)}
            </span>
          )}
        </div>
      </Card>

      {insightId && (
        <div className="flex items-center gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] px-4 py-2.5 text-sm">
          <Sparkles className="size-4 text-indigo-500" />
          <span>Evidence sessions for insight: <Link to={`/insights/${insightId}`} className="font-semibold hover:underline">{INSIGHT_NAMES[insightId] ?? insightId}</Link></span>
          <button onClick={() => { params.delete('insight'); setParams(params) }} className="ml-auto text-muted hover:text-fg" aria-label="Clear insight filter"><X className="size-4" /></button>
        </div>
      )}

      <Card className={cn('overflow-hidden transition-opacity', isFetching && 'opacity-70')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3 text-xs text-muted">
          <span><b className="text-fg">{data?.length ?? '–'}</b> sessions match</span>
          <span>Click any row to watch the replay</span>
        </div>
        {!data ? (
          <div className="space-y-2 p-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : data.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted">No sessions match. Try removing a filter.</div>
        ) : (
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="w-12 py-2 pl-5" />
                <th className="py-2 font-medium">What happened</th>
                <th className="py-2 font-medium">Device</th>
                <th className="py-2 font-medium">Journey</th>
                <th className="py-2 font-medium">Signals</th>
                <th className="py-2 text-right font-medium">Duration</th>
                <th className="py-2 text-right font-medium">Started</th>
                <th className="py-2 pr-5 pl-4 font-medium">Relevance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map(s => (
                <tr key={s.id} onClick={() => navigate(`/sessions/${s.id}${s.signals.length ? '?at=problem' : ''}`)} className="group cursor-pointer hover:bg-subtle">
                  <td className="py-3 pl-5">
                    <span className="grid size-8 place-items-center rounded-lg bg-subtle text-muted transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <Play className="size-3.5 translate-x-px" fill="currentColor" />
                    </span>
                  </td>
                  <td className="max-w-[320px] py-3 pr-4">
                    <div className="truncate font-medium">{s.reason}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                      {s.user} · {s.id}
                      {s.realRecording && <Badge tone="indigo">Real SDK</Badge>}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    <div className="flex items-center gap-1.5">
                      {s.platform === 'ios' ? <Apple className="size-3.5 text-muted" /> : <Smartphone className="size-3.5 text-muted" />}
                      <span className="truncate">{s.device.split(' · ')[0]}</span>
                    </div>
                    <div className="text-[11px] text-muted">{s.device.split(' · ')[1]} · {s.appVersion}</div>
                  </td>
                  <td className="py-3 pr-4 text-[11px] text-muted">
                    {s.screens.slice(0, 3).join(' → ')}{s.screens.length > 3 && ` +${s.screens.length - 3}`}
                  </td>
                  <td className="py-3 pr-4"><div className="flex flex-wrap gap-1">{s.signals.length ? s.signals.map(sig => <SignalBadge key={sig} signal={sig} />) : <span className="text-[11px] text-muted">Smooth</span>}</div></td>
                  <td className="py-3 text-right text-xs tabular">{fmtDuration(s.durationSec)}</td>
                  <td className="py-3 text-right text-xs whitespace-nowrap text-muted">{s.startedAgo}</td>
                  <td className="py-3 pr-5 pl-4">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-subtle">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: `${(s.relevance ?? 0) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
