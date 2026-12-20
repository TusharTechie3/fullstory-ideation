import { Info } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Sparkline } from '@/components/charts/Sparkline'
import { Tooltip } from '@/components/ui/tooltip'
import type { Kpi } from '@/api/types'
import { cn, fmtCompact, fmtPercent } from '@/lib/utils'
import { useCountUp } from '@/lib/useCountUp'

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const animated = useCountUp(kpi.value)
  const improving = kpi.delta === 0 ? null : (kpi.delta > 0) === kpi.goodWhenUp
  const deltaText =
    kpi.deltaKind === 'relative'
      ? `${kpi.delta >= 0 ? '+' : '−'}${fmtPercent(Math.abs(kpi.delta))}`
      : `${kpi.delta >= 0 ? '+' : '−'}${(Math.abs(kpi.delta) * 100).toFixed(2)} pts`

  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
        {kpi.label}
        <Tooltip content={kpi.hint}>
          <Info className="size-3 cursor-help opacity-60" />
        </Tooltip>
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="tabular text-2xl font-semibold tracking-tight">
          {kpi.format === 'percent' ? fmtPercent(animated) : fmtCompact(animated)}
        </span>
        <span
          className={cn(
            'tabular text-xs font-medium',
            improving === null ? 'text-muted' : improving ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
          )}
        >
          {deltaText}
        </span>
      </div>
      <div className="mt-2">
        <Sparkline data={kpi.series} color={improving === false ? '#ef4444' : '#6366f1'} />
      </div>
    </Card>
  )
}
