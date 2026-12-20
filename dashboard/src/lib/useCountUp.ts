import { useEffect, useRef, useState } from 'react'

/** Animates a number from its previous value to `target`. */
export function useCountUp(target: number, durationMs = 700): number {
  const [value, setValue] = useState(target)
  const from = useRef(0)

  useEffect(() => {
    const start = performance.now()
    const initial = from.current
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(initial + (target - initial) * eased)
      if (p < 1) raf = requestAnimationFrame(step)
      else from.current = target
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, durationMs])

  return value
}
