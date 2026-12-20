import { Angry, Bug, CircleSlash, TriangleAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Signal } from '@/api/types'

const SIGNALS: Record<Signal, { label: string; tone: 'amber' | 'neutral' | 'red'; icon: typeof Angry }> = {
  rage: { label: 'Rage tap', tone: 'amber', icon: Angry },
  dead: { label: 'Dead tap', tone: 'neutral', icon: CircleSlash },
  error: { label: 'Error', tone: 'red', icon: TriangleAlert },
  crash: { label: 'Crash', tone: 'red', icon: Bug },
}

export function SignalBadge({ signal }: { signal: Signal }) {
  const s = SIGNALS[signal]
  const Icon = s.icon
  return (
    <Badge tone={s.tone}>
      <Icon className="size-3" />
      {s.label}
    </Badge>
  )
}
