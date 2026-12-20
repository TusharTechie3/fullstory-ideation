import { useRef } from 'react'
import type { Recording } from '@perceptra/player'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { fmtClock, MARKER_STYLE } from './markers'

export function Timeline({ recording, time, onSeek }: { recording: Recording; time: number; onSeek: (t: number) => void }) {
  const track = useRef<HTMLDivElement>(null)
  const dur = recording.duration || 1
  const pct = (t: number) => `${(t / dur) * 100}%`

  const seekFromEvent = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    onSeek(((clientX - r.left) / r.width) * dur)
  }

  const visible = recording.markers.filter(m => MARKER_STYLE[m.kind].problem || m.kind === 'screen' || m.kind === 'custom')

  return (
    <div
      ref={track}
      className="group relative h-9 cursor-pointer touch-none select-none"
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId)
        seekFromEvent(e.clientX)
      }}
      onPointerMove={e => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) seekFromEvent(e.clientX)
      }}
    >
      <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-line">
        {recording.idleRanges.map(([a, b]) => (
          <div
            key={a}
            className="absolute inset-y-0 bg-[repeating-linear-gradient(135deg,transparent_0_3px,rgba(100,116,139,.25)_3px_6px)]"
            style={{ left: pct(a), width: pct(b - a) }}
          />
        ))}
        <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: pct(time) }} />
      </div>

      {visible.map((m, i) => {
        const style = MARKER_STYLE[m.kind]
        const isScreen = m.kind === 'screen'
        return (
          <Tooltip key={i} content={<span><b>{fmtClock(m.time)}</b> · {m.label}{m.detail ? ` · ${m.detail}` : ''}</span>}>
            <div
              className={cn(
                'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-150',
                isScreen ? 'h-4 w-0.5 rounded-full bg-indigo-400/70' : cn('size-3 rounded-full ring-2 ring-surface', style.dot),
              )}
              style={{ left: pct(m.time) }}
              onPointerDown={e => {
                e.stopPropagation()
                onSeek(Math.max(0, m.time - 500))
              }}
            />
          </Tooltip>
        )
      })}

      <div
        className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-600 shadow-md"
        style={{ left: pct(time) }}
      />
    </div>
  )
}
