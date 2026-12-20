import { Apple, CirclePlay, Play, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader } from '@/components/ui/card'
import type { SessionSummary } from '@/api/types'
import { fmtDuration } from '@/lib/utils'
import { SignalBadge } from './SignalBadge'

export function SessionsToWatch({ sessions }: { sessions: SessionSummary[] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Sessions worth watching"
        subtitle="Picked by Perceptra for what they reveal"
        icon={<CirclePlay className="size-4" />}
        action={<Link to="/sessions" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">All sessions →</Link>}
      />
      <ul className="flex-1 divide-y divide-line px-2 pb-2">
        {sessions.map(s => (
          <li key={s.id}>
            <Link to={`/sessions/${s.id}${s.signals.length ? '?at=problem' : ''}`} className="group flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-subtle">
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-subtle text-muted group-hover:bg-indigo-600 group-hover:text-white">
                <Play className="size-3.5 group-hover:hidden" />
                {s.platform === 'ios' ? <Apple className="hidden size-3.5 group-hover:block" /> : <Smartphone className="hidden size-3.5 group-hover:block" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-medium">{s.reason}</span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-muted">
                  {s.user} · {s.device} · {fmtDuration(s.durationSec)} · {s.startedAgo}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {s.realRecording && <Badge tone="indigo">Real SDK recording</Badge>}
                  {s.signals.map(sig => <SignalBadge key={sig} signal={sig} />)}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
