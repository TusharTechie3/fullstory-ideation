import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Filters } from '@/api/types'

// 14 days so the latest release (and its impact) is visible by default
const defaults: Filters = { platform: 'all', rangeDays: 14, segment: 'all' }

const FiltersContext = createContext<{ filters: Filters; setFilters: (f: Partial<Filters>) => void }>({
  filters: defaults,
  setFilters: () => {},
})

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, set] = useState<Filters>(defaults)
  return (
    <FiltersContext.Provider value={{ filters, setFilters: f => set(prev => ({ ...prev, ...f })) }}>
      {children}
    </FiltersContext.Provider>
  )
}

export const useFilters = () => useContext(FiltersContext)
