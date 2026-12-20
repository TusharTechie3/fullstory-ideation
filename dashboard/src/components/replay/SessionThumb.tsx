import { Play } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '@/api/hooks'
import { Skeleton } from '@/components/ui/skeleton'
import { MARKER_STYLE } from './markers'
import { usePerceptraPlayer } from './usePerceptraPlayer'

/** Static preview of a session, frozen at its first problem. */
export function SessionThumb({ id, height = 300 }: { id: string; height?: number }) {
  const { data } = useSession(id)
  const { ref, player, recording } = usePerceptraPlayer(data?.records, { gestures: false })

  useEffect(() => {
    if (!player || !recording) return
    const problem = recording.markers.find(m => MARKER_STYLE[m.kind].problem)
    player.seek(problem ? problem.time + 300 : recording.duration / 3)
  }, [player, recording])

  return (
    <Link to={`/sessions/${id}?at=problem`} className="group relative block overflow-hidden rounded-xl bg-subtle" style={{ height }}>
      {!data && <Skeleton className="absolute inset-0" />}
      <div ref={ref} className="pointer-events-none absolute inset-0" />
      <div className="absolute inset-0 grid place-items-center bg-slate-900/0 transition-colors group-hover:bg-slate-900/25">
        <span className="grid size-12 scale-90 place-items-center rounded-full bg-white/95 text-indigo-600 opacity-0 shadow-lg transition-all group-hover:scale-100 group-hover:opacity-100">
          <Play className="size-5 translate-x-0.5" fill="currentColor" />
        </span>
      </div>
    </Link>
  )
}
