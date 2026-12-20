import { RefreshCw, Share2 } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useHome } from '@/api/hooks'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useFilters } from '@/lib/filters'
import { cn, greeting } from '@/lib/utils'
import { FeaturesCard } from './FeaturesCard'
import { FunnelCard } from './FunnelCard'
import { HotspotsCard } from './HotspotsCard'
import { InsightsCard } from './InsightsCard'
import { KpiCard } from './KpiCard'
import { PrivacyCard } from './PrivacyCard'
import { SessionsToWatch } from './SessionsToWatch'
import { TrafficChart } from './TrafficChart'
import { WeeklyBrief } from './WeeklyBrief'

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={cn('h-full [&>*]:h-full', className)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

export function HomePage() {
  const { filters } = useFilters()
  const { data, isFetching, refetch } = useHome(filters)

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{greeting()}, Tushar</h1>
          <p className="mt-0.5 text-sm text-muted">
            Here’s how people experienced <span className="font-medium text-fg">PaySure Bank</span> in the last {filters.rangeDays} days.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="indigo">Demo data</Badge>
          <Button variant="ghost" onClick={() => refetch()}>
            <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} /> Refresh
          </Button>
          <Button><Share2 className="size-3.5" /> Share report</Button>
        </div>
      </div>

      {!data ? (
        <HomeSkeleton />
      ) : (
        <div className={cn('space-y-5 transition-opacity', isFetching && 'opacity-70')}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {data.kpis.map((k, i) => (
              <Reveal key={k.key} delay={i * 0.04}><KpiCard kpi={k} /></Reveal>
            ))}
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Reveal delay={0.1} className="xl:col-span-2"><InsightsCard insights={data.insights} /></Reveal>
            <Reveal delay={0.15}><WeeklyBrief paragraphs={data.brief} rangeDays={filters.rangeDays} /></Reveal>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Reveal delay={0.2} className="xl:col-span-2"><TrafficChart daily={data.daily} release={data.release} /></Reveal>
            <Reveal delay={0.25}><SessionsToWatch sessions={data.sessions} /></Reveal>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Reveal delay={0.3}><FunnelCard name={data.funnel.name} steps={data.funnel.steps} /></Reveal>
            <Reveal delay={0.35}><FeaturesCard features={data.features} /></Reveal>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Reveal delay={0.4}><HotspotsCard hotspots={data.hotspots} /></Reveal>
            <Reveal delay={0.45}><PrivacyCard privacy={data.privacy} /></Reveal>
          </div>
        </div>
      )}
    </div>
  )
}

function HomeSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <Skeleton className="h-80 rounded-xl xl:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <Skeleton className="h-80 rounded-xl xl:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  )
}
