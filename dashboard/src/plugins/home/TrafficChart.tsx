import { Activity } from 'lucide-react'
import { useMemo } from 'react'
import { Card, CardHeader } from '@/components/ui/card'
import { EChart, useChartColors } from '@/components/charts/EChart'
import type { DailyPoint } from '@/api/types'
import { fmtCompact } from '@/lib/utils'

export function TrafficChart({ daily, release }: { daily: DailyPoint[]; release: { version: string; date: string } }) {
  const c = useChartColors()

  const option = useMemo(() => {
    const releaseVisible = daily.some(d => d.date === release.date)
    return {
      grid: { left: 8, right: 8, top: 44, bottom: 4, containLabel: true },
      legend: { top: 0, right: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, textStyle: { color: c.text, fontSize: 11 } },
      tooltip: {
        trigger: 'axis',
        backgroundColor: c.tooltipBg,
        borderColor: c.tooltipBorder,
        textStyle: { color: c.tooltipText, fontSize: 12 },
        valueFormatter: (v: number) => (v < 1 ? `${(v * 100).toFixed(1)}%` : fmtCompact(v)),
      },
      xAxis: {
        type: 'category',
        data: daily.map(d => d.date),
        boundaryGap: false,
        axisLine: { lineStyle: { color: c.grid } },
        axisTick: { show: false },
        axisLabel: { color: c.text, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          splitLine: { lineStyle: { color: c.grid } },
          axisLabel: { color: c.text, fontSize: 11, formatter: (v: number) => fmtCompact(v) },
        },
        {
          type: 'value',
          min: 0.4,
          max: 0.8,
          splitLine: { show: false },
          axisLabel: { color: c.text, fontSize: 11, formatter: (v: number) => `${Math.round(v * 100)}%` },
        },
      ],
      series: [
        {
          name: 'Daily active users',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: daily.map(d => Math.round(d.users)),
          lineStyle: { width: 2, color: c.primary },
          itemStyle: { color: c.primary },
          areaStyle: {
            color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(99,102,241,0.25)' }, { offset: 1, color: 'rgba(99,102,241,0)' }] },
          },
          markLine: releaseVisible
            ? {
                symbol: 'none',
                silent: true,
                lineStyle: { color: c.danger, type: 'dashed', width: 1.5 },
                label: { formatter: `${release.version} released`, color: c.danger, fontSize: 11, position: 'end' },
                data: [{ xAxis: release.date }],
              }
            : undefined,
        },
        {
          name: 'KYC completion',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          showSymbol: false,
          data: daily.map(d => d.kycCompletion),
          lineStyle: { width: 2, color: c.secondary },
          itemStyle: { color: c.secondary },
        },
      ],
    }
  }, [daily, release, c])

  return (
    <Card className="flex flex-col">
      <CardHeader title="Usage & KYC completion" subtitle="Release markers show what changed when" icon={<Activity className="size-4" />} />
      <div className="relative min-h-[300px] flex-1">
        <div className="absolute inset-0 px-4 pb-4">
          <EChart option={option} height="100%" />
        </div>
      </div>
    </Card>
  )
}
