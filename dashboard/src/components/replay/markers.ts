import { Angry, Bug, CircleAlert, Globe, Hand, MousePointerClick, MoveVertical, Smartphone, Sparkle, type LucideIcon } from 'lucide-react'
import type { MarkerKind } from '@perceptra/player'

export const MARKER_STYLE: Record<MarkerKind, { icon: LucideIcon; color: string; dot: string; problem: boolean }> = {
  screen: { icon: Smartphone, color: 'text-indigo-600 dark:text-indigo-400', dot: 'bg-indigo-500', problem: false },
  tap: { icon: MousePointerClick, color: 'text-muted', dot: 'bg-slate-400', problem: false },
  swipe: { icon: MoveVertical, color: 'text-muted', dot: 'bg-slate-400', problem: false },
  rage: { icon: Angry, color: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500', problem: true },
  error: { icon: CircleAlert, color: 'text-red-600 dark:text-red-400', dot: 'bg-red-500', problem: true },
  'network-error': { icon: Globe, color: 'text-red-600 dark:text-red-400', dot: 'bg-red-500', problem: true },
  network: { icon: Globe, color: 'text-muted', dot: 'bg-slate-400', problem: false },
  crash: { icon: Bug, color: 'text-red-700 dark:text-red-400', dot: 'bg-red-700', problem: true },
  custom: { icon: Sparkle, color: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500', problem: false },
}

export const PROTECTED_ICON = Hand

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
