import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, MarkLineComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
import type { EChartsCoreOption } from 'echarts/core'
import { useTheme } from '@/lib/theme'

echarts.use([LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent, MarkLineComponent, SVGRenderer])

export function EChart({ option, height = 260 }: { option: EChartsCoreOption; height?: number | string }) {
  const ref = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const el = ref.current!
    chart.current = echarts.init(el, undefined, { renderer: 'svg' })
    const ro = new ResizeObserver(() => chart.current?.resize())
    ro.observe(el)
    return () => {
      ro.disconnect()
      chart.current?.dispose()
    }
  }, [])

  useEffect(() => {
    chart.current?.setOption(option, true)
  }, [option])

  return <div ref={ref} style={{ height }} />
}

export function useChartColors() {
  const { theme } = useTheme()
  const dark = theme === 'dark'
  return {
    text: dark ? '#8a93a8' : '#64748b',
    grid: dark ? '#232835' : '#eef0f3',
    tooltipBg: dark ? '#181c25' : '#ffffff',
    tooltipBorder: dark ? '#232835' : '#e5e7eb',
    tooltipText: dark ? '#e8eaf0' : '#0f172a',
    primary: '#6366f1',
    secondary: '#f59e0b',
    danger: '#ef4444',
  }
}
