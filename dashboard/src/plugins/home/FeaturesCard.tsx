import { MousePointerClick, TrendingDown, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardHeader } from '@/components/ui/card'
import type { Feature } from '@/api/types'
import { cn, fmtPercent } from '@/lib/utils'

export function FeaturesCard({ features }: { features: Feature[] }) {
  const max = Math.max(...features.map(f => f.usersPct))
  return (
    <Card>
      <CardHeader
        title="Most used features"
        subtitle="Share of active users who used each feature"
        icon={<MousePointerClick className="size-4" />}
        action={<Link to="/features" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">All features →</Link>}
      />
      <ol className="space-y-3 px-5 pb-5">
        {features.map((f, i) => {
          const up = f.trend >= 0
          const Trend = up ? TrendingUp : TrendingDown
          return (
            <li key={f.name} className="flex items-center gap-3">
              <span className="w-4 text-xs font-semibold text-muted tabular">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13px] font-medium">
                    {f.name} <span className="text-[11px] font-normal text-muted">· {f.screen}</span>
                  </span>
                  <span className="text-xs font-semibold tabular">{fmtPercent(f.usersPct, 0)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${(f.usersPct / max) * 100}%` }} />
                </div>
              </div>
              <span
                className={cn(
                  'inline-flex w-16 items-center justify-end gap-1 text-[11px] font-medium tabular',
                  up ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
                )}
              >
                <Trend className="size-3" />
                {up ? '+' : '−'}{fmtPercent(Math.abs(f.trend), 0)}
              </span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
