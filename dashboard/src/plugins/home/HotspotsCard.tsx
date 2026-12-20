import { Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardHeader } from '@/components/ui/card'
import type { Hotspot } from '@/api/types'
import { cn, fmtCompact } from '@/lib/utils'
import { SignalBadge } from './SignalBadge'

export function HotspotsCard({ hotspots }: { hotspots: Hotspot[] }) {
  return (
    <Card>
      <CardHeader
        title="Frustration hotspots"
        subtitle="Where users struggle most, by people affected"
        icon={<Flame className="size-4" />}
        action={<Link to="/frustration" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">View all →</Link>}
      />
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-y border-line text-[11px] text-muted">
            <th className="px-5 py-2 font-medium">Element</th>
            <th className="py-2 font-medium">Signal</th>
            <th className="py-2 text-right font-medium">Users</th>
            <th className="px-5 py-2 text-right font-medium">vs prev.</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {hotspots.map(h => (
            <tr key={h.element} className="hover:bg-subtle">
              <td className="px-5 py-2.5">
                <div className="font-medium">“{h.element}”</div>
                <div className="text-[11px] text-muted">{h.screen}</div>
              </td>
              <td className="py-2.5"><SignalBadge signal={h.signal} /></td>
              <td className="py-2.5 text-right font-semibold tabular">{fmtCompact(h.users)}</td>
              <td className={cn('px-5 py-2.5 text-right text-xs font-medium tabular', h.trend > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400')}>
                {h.trend > 0 ? '▲' : '▼'} {Math.round(Math.abs(h.trend) * 100)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
