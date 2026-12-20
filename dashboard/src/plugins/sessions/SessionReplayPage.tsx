import {
  ArrowLeft, Bot, ChevronsRight, FastForward, Link2, Lock, Pause, Play, ShieldCheck, Sparkles, Ticket, Timer,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import type { Marker } from '@perceptra/player'
import { useSession } from '@/api/hooks'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { Tooltip } from '@/components/ui/tooltip'
import { fmtClock, MARKER_STYLE } from '@/components/replay/markers'
import { Timeline } from '@/components/replay/Timeline'
import { usePerceptraPlayer } from '@/components/replay/usePerceptraPlayer'
import { SignalBadge } from '@/plugins/home/SignalBadge'
import { cn, fmtDuration } from '@/lib/utils'

type Tab = 'events' | 'network' | 'user'

export function SessionReplayPage() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const { data, isLoading } = useSession(id)
  const { ref, player, recording, snap } = usePerceptraPlayer(data?.records, { autoplay: false, skipIdle: true })
  const [tab, setTab] = useState<Tab>('events')
  const [showTaps, setShowTaps] = useState(false)
  const toast = useToast()

  const time = snap?.time ?? 0
  const problems = useMemo(() => recording?.markers.filter(m => MARKER_STYLE[m.kind].problem) ?? [], [recording])

  // Deep links: ?at=problem jumps to the first issue, ?t=12000 to a timestamp
  useEffect(() => {
    if (!player || !recording) return
    const at = params.get('at')
    const t = Number(params.get('t'))
    if (at === 'problem' && problems[0]) player.seek(Math.max(0, problems[0].time - 2500))
    else if (t) player.seek(t)
    player.play()
  }, [player, recording]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!player || (e.target as HTMLElement).closest('input, textarea')) return
      if (e.code === 'Space') { e.preventDefault(); player.toggle() }
      if (e.key === 'ArrowRight') player.seek(time + 5000)
      if (e.key === 'ArrowLeft') player.seek(time - 5000)
      if (e.key === 'n') nextProblem()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const nextProblem = () => {
    const next = problems.find(p => p.time > time + 600) ?? problems[0]
    if (next && player) player.seek(Math.max(0, next.time - 1500))
  }

  if (!isLoading && !data) {
    return <div className="p-10 text-center text-sm text-muted">Session not found. <Link className="text-indigo-600" to="/sessions">Back to sessions</Link></div>
  }

  const s = data?.summary

  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-5 py-3">
          <Link to="/sessions" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-fg" aria-label="Back">
            <ArrowLeft className="size-4" />
          </Link>
          {s ? (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[15px] font-semibold">{s.reason}</h1>
                {s.realRecording && <Badge tone="indigo">Real SDK recording</Badge>}
                {s.signals.map(sig => <SignalBadge key={sig} signal={sig} />)}
              </div>
              <div className="mt-0.5 truncate text-xs text-muted">
                Session {s.id} · {s.user} · {s.device} · {s.appVersion} · {fmtDuration(s.durationSec)} · {s.startedAgo}
              </div>
            </div>
          ) : <Skeleton className="h-9 w-96" />}
          <div className="ml-auto flex items-center gap-2">
            {s?.insightId && (
              <Link to={`/insights/${s.insightId}`}><Button><Sparkles className="size-3.5 text-indigo-500" /> Related insight</Button></Link>
            )}
            <Button onClick={() => { navigator.clipboard?.writeText(`${location.origin}/sessions/${id}?t=${Math.round(time)}`); toast('Link copied — opens at ' + fmtClock(time)) }}>
              <Link2 className="size-3.5" /> Share moment
            </Button>
            <Button variant="primary" onClick={() => toast('Jira issue PAY-1432 created with replay link')}>
              <Ticket className="size-3.5" /> Create Jira issue
            </Button>
          </div>
        </div>

        {data && (
          <div className="mx-5 mt-4 flex gap-3 rounded-xl border border-indigo-500/20 bg-gradient-to-r from-indigo-500/[0.07] to-purple-500/[0.07] p-3.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 text-white">
              <Bot className="size-4" />
            </span>
            <div>
              <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">AI session summary</div>
              <p className="mt-0.5 text-[13px] leading-relaxed">{data.aiSummary}</p>
            </div>
          </div>
        )}

        <div className="relative min-h-[420px] flex-1 bg-[radial-gradient(circle_at_50%_40%,rgba(99,102,241,0.08),transparent_60%)]">
          <div ref={ref} className="absolute inset-0 py-2" />
          {snap?.screen && (
            <div className="absolute top-4 left-5 rounded-lg border border-line bg-surface/90 px-2.5 py-1.5 text-xs shadow-sm backdrop-blur">
              <span className="text-muted">Screen</span> <span className="font-semibold">{snap.screen}</span>
            </div>
          )}
          <div className="absolute top-4 right-5 flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="size-3.5" /> Masked on device · PIN & OTP blocked
          </div>
        </div>

        <div className="border-t border-line bg-surface px-5 pt-2 pb-3">
          {recording ? <Timeline recording={recording} time={time} onSeek={t => player?.seek(t)} /> : <div className="h-9" />}
          <div className="flex items-center gap-2">
            <button
              onClick={() => player?.toggle()}
              className="grid size-10 place-items-center rounded-full bg-indigo-600 text-white shadow-md transition hover:bg-indigo-500"
              aria-label={snap?.playing ? 'Pause' : 'Play'}
            >
              {snap?.playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4 translate-x-px" fill="currentColor" />}
            </button>
            <span className="w-24 text-xs text-muted tabular">{fmtClock(time)} / {fmtClock(snap?.duration ?? 0)}</span>
            <div className="flex rounded-lg border border-line p-0.5">
              {[1, 2, 4].map(sp => (
                <button
                  key={sp}
                  onClick={() => player?.setSpeed(sp)}
                  className={cn('rounded-md px-2 py-1 text-xs font-medium', snap?.speed === sp ? 'bg-indigo-600 text-white' : 'text-muted hover:text-fg')}
                >
                  {sp}×
                </button>
              ))}
            </div>
            <Tooltip content="Jump over moments with no activity">
              <button
                onClick={() => player?.setSkipIdle(!snap?.skipIdle)}
                className={cn('flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium',
                  snap?.skipIdle ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300' : 'border-line text-muted')}
              >
                <FastForward className="size-3.5" /> Skip idle
              </button>
            </Tooltip>
            <Button onClick={nextProblem} disabled={!problems.length}>
              <ChevronsRight className="size-3.5" /> Next problem
              <kbd className="ml-1 rounded border border-line px-1 text-[10px] text-muted">N</kbd>
            </Button>
            <div className="ml-auto hidden items-center gap-3 text-[11px] text-muted lg:flex">
              <span><kbd className="rounded border border-line px-1">Space</kbd> play/pause</span>
              <span><kbd className="rounded border border-line px-1">← →</kbd> 5 s</span>
            </div>
          </div>
        </div>
      </div>

      <aside className="flex w-[360px] shrink-0 flex-col border-l border-line bg-surface">
        <div className="flex gap-1 border-b border-line px-3 pt-3">
          {(['events', 'network', 'user'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn('relative px-3 pb-2.5 text-[13px] font-medium capitalize', tab === t ? 'text-fg' : 'text-muted hover:text-fg')}
            >
              {t === 'user' ? 'User & device' : t}
              {t !== 'user' && recording && (
                <span className="ml-1.5 rounded bg-subtle px-1 text-[10px] text-muted">
                  {t === 'events' ? recording.markers.filter(m => showTaps || (m.kind !== 'tap' && m.kind !== 'swipe' && m.kind !== 'network')).length
                    : recording.markers.filter(m => m.kind === 'network' || m.kind === 'network-error').length}
                </span>
              )}
              {tab === t && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-indigo-600" />}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {!recording ? (
            <div className="space-y-2 p-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : tab === 'events' ? (
            <EventsList
              markers={recording.markers.filter(m => showTaps || (m.kind !== 'tap' && m.kind !== 'swipe' && m.kind !== 'network'))}
              time={time}
              playing={!!snap?.playing}
              onSeek={t => player?.seek(t)}
              showTaps={showTaps}
              onToggleTaps={() => setShowTaps(v => !v)}
            />
          ) : tab === 'network' ? (
            <NetworkList markers={recording.markers.filter(m => m.kind === 'network' || m.kind === 'network-error')} time={time} onSeek={t => player?.seek(t)} />
          ) : (
            <UserPanel rows={data?.user ?? []} masked={countMasked(recording)} />
          )}
        </div>
      </aside>
    </div>
  )
}

function EventsList({ markers, time, playing, onSeek, showTaps, onToggleTaps }: {
  markers: Marker[]; time: number; playing: boolean; onSeek: (t: number) => void; showTaps: boolean; onToggleTaps: () => void
}) {
  const activeRef = useRef<HTMLLIElement>(null)
  const active = markers.reduce((acc, m, i) => (m.time <= time + 50 ? i : acc), -1)

  useEffect(() => {
    if (playing) activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active, playing])

  return (
    <div>
      <label className="flex cursor-pointer items-center gap-2 border-b border-line px-4 py-2 text-xs text-muted">
        <input type="checkbox" checked={showTaps} onChange={onToggleTaps} className="accent-indigo-600" />
        Show every tap, swipe and request
      </label>
      <ol className="py-1">
        {markers.map((m, i) => {
          const st = MARKER_STYLE[m.kind]
          const Icon = st.icon
          return (
            <li key={i} ref={i === active ? activeRef : undefined}>
              <button
                onClick={() => onSeek(Math.max(0, m.time - 400))}
                className={cn(
                  'flex w-full items-start gap-3 px-4 py-2 text-left transition-colors hover:bg-subtle',
                  i === active && 'bg-indigo-500/[0.08]',
                  m.time > time + 50 && 'opacity-55',
                )}
              >
                <span className="w-9 pt-0.5 text-[11px] text-muted tabular">{fmtClock(m.time)}</span>
                <span className={cn('mt-0.5', st.color)}><Icon className="size-3.5" /></span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-[13px] leading-snug', st.problem && 'font-semibold')}>{m.label}</span>
                  {m.detail && <span className="block truncate text-[11px] text-muted">{m.detail}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function NetworkList({ markers, time, onSeek }: { markers: Marker[]; time: number; onSeek: (t: number) => void }) {
  return (
    <table className="w-full text-left text-xs">
      <thead className="sticky top-0 bg-surface text-[11px] text-muted">
        <tr className="border-b border-line">
          <th className="px-4 py-2 font-medium">Request</th>
          <th className="py-2 font-medium">Status</th>
          <th className="px-4 py-2 text-right font-medium">Time</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {markers.map((m, i) => {
          const r = m.record?.t === 'network' ? m.record : null
          if (!r) return null
          return (
            <tr key={i} onClick={() => onSeek(Math.max(0, m.time - 400))} className={cn('cursor-pointer hover:bg-subtle', m.time > time && 'opacity-55')}>
              <td className="px-4 py-2">
                <div className="font-medium"><span className="text-muted">{r.method}</span> {r.path}</div>
                <div className="text-[11px] text-muted">at {fmtClock(m.time)}</div>
              </td>
              <td className="py-2"><Badge tone={r.status >= 500 ? 'red' : r.status >= 400 ? 'amber' : 'green'}>{r.status}</Badge></td>
              <td className={cn('px-4 py-2 text-right tabular', r.dur > 2000 && 'font-semibold text-amber-600')}>{(r.dur / 1000).toFixed(2)} s</td>
            </tr>
          )
        })}
      </tbody>
      <tfoot>
        <tr><td colSpan={3} className="px-4 py-3 text-[11px] text-muted">Only method, route pattern, status and timing are captured — never headers or bodies.</td></tr>
      </tfoot>
    </table>
  )
}

function UserPanel({ rows, masked }: { rows: { label: string; value: string }[]; masked: { text: number; blocked: number } }) {
  return (
    <div className="space-y-5 p-4">
      <dl className="divide-y divide-line rounded-xl border border-line">
        {rows.map(r => (
          <div key={r.label} className="flex justify-between gap-4 px-3.5 py-2.5 text-xs">
            <dt className="text-muted">{r.label}</dt>
            <dd className="text-right font-medium">{r.value}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-xl bg-emerald-500/[0.07] p-4 ring-1 ring-emerald-500/20">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400"><Lock className="size-4" /> Privacy in this session</div>
        <ul className="mt-2.5 space-y-1.5 text-xs">
          <li className="flex justify-between"><span className="text-muted">Text elements masked on device</span><b className="tabular">{masked.text}</b></li>
          <li className="flex justify-between"><span className="text-muted">Protected screens / fields</span><b className="tabular">{masked.blocked}</b></li>
          <li className="flex justify-between"><span className="text-muted">Keystrokes recorded</span><b>0</b></li>
          <li className="flex justify-between"><span className="text-muted">Personal values stored</span><b>0</b></li>
        </ul>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-muted"><Timer className="size-3.5" /> Auto-deletes in 30 days · stored in India (Mumbai)</div>
    </div>
  )
}

function countMasked(rec: { frames: { t: string; nodes?: { m?: number; type: string }[]; add?: { m?: number; type: string }[] }[] }) {
  let text = 0
  let blocked = 0
  for (const f of rec.frames) {
    for (const n of f.nodes ?? f.add ?? []) {
      if (n.m) text++
      if (n.type === 'blocked') blocked++
    }
  }
  return { text, blocked }
}
