import { Funnel } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Card, CardHeader } from '@/components/ui/card'
import type { FunnelStep } from '@/api/types'
import { cn, fmtCompact, fmtPercent } from '@/lib/utils'

export function FunnelCard({ name, steps }: { name: string; steps: FunnelStep[] }) {
  const top = steps[0]?.users || 1
  const drops = steps.map((s, i) => (i === 0 ? 0 : 1 - s.users / steps[i - 1].users))
  const worst = drops.indexOf(Math.max(...drops))

  return (
    <Card>
      <CardHeader
        title={name}
        subtitle={`${fmtPercent(steps[steps.length - 1].users / top)} end-to-end conversion`}
        icon={<Funnel className="size-4" />}
        action={<Link to="/funnels" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">Open funnel →</Link>}
      />
      <div className="space-y-2.5 px-5 pb-5">
        {steps.map((s, i) => {
          const pct = s.users / top
          const isWorst = i === worst
          return (
            <div key={s.label}>
              {i > 0 && (
                <div className={cn('mb-1 pl-1 text-[11px] tabular', isWorst ? 'font-semibold text-red-600 dark:text-red-400' : 'text-muted')}>
                  ↓ {fmtPercent(drops[i])} drop{isWorst && ' · biggest drop-off'}
                </div>
              )}
              <div className="flex items-center gap-3">
                <div className="w-28 shrink-0 text-xs font-medium">{s.label}</div>
                <div className="relative h-7 flex-1 overflow-hidden rounded-md bg-subtle">
                  <motion.div
                    className={cn('h-full rounded-md', isWorst ? 'bg-gradient-to-r from-red-500 to-rose-400' : 'bg-gradient-to-r from-indigo-500 to-purple-500')}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct * 100}%` }}
                    transition={{ duration: 0.6, delay: i * 0.06, ease: 'easeOut' }}
                  />
                </div>
                <div className="w-24 shrink-0 text-right text-xs tabular">
                  <span className="font-semibold">{fmtPercent(pct, 0)}</span>
                  <span className="text-muted"> · {fmtCompact(s.users)}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
