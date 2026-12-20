import { useEffect, useRef, useState } from 'react'
import { PerceptraPlayer, type PlayerOptions, type PlayerSnapshot, type Recording, type WireRecord } from '@perceptra/player'

/** Mounts a framework-agnostic PerceptraPlayer into a React-managed element. */
export function usePerceptraPlayer(records: WireRecord[] | undefined, options: PlayerOptions = {}) {
  const ref = useRef<HTMLDivElement>(null)
  const [player, setPlayer] = useState<PerceptraPlayer | null>(null)
  const [recording, setRecording] = useState<Recording | null>(null)
  const [snap, setSnap] = useState<PlayerSnapshot | null>(null)
  const optionsRef = useRef(options)

  useEffect(() => {
    if (!ref.current || !records) return
    const p = new PerceptraPlayer(ref.current, optionsRef.current)
    setRecording(p.load(records))
    const unsubscribe = p.subscribe(setSnap)
    setPlayer(p)
    return () => {
      unsubscribe()
      p.destroy()
      setPlayer(null)
    }
  }, [records])

  return { ref, player, recording, snap }
}
