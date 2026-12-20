import { Bell, CalendarDays, Moon, Search, Smartphone, Sun, Users } from 'lucide-react'
import { Select } from '@/components/ui/select'
import { Tooltip } from '@/components/ui/tooltip'
import { useFilters } from '@/lib/filters'
import { useTheme } from '@/lib/theme'
import type { Platform, RangeDays, Segment } from '@/api/types'

export function Topbar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const { filters, setFilters } = useFilters()
  const { theme, toggle } = useTheme()

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/80 px-6 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-line px-2.5 py-1 whitespace-nowrap">
          <span className="grid size-5 place-items-center rounded-md bg-emerald-600 text-[10px] font-bold text-white">P</span>
          <span className="text-xs font-semibold">PaySure Bank</span>
        </div>
        <Select<Platform>
          value={filters.platform}
          onChange={platform => setFilters({ platform })}
          icon={<Smartphone className="size-3.5" />}
          options={[
            { value: 'all', label: 'All platforms' },
            { value: 'android', label: 'Android' },
            { value: 'ios', label: 'iOS' },
          ]}
        />
        <Select<RangeDays>
          value={filters.rangeDays}
          onChange={rangeDays => setFilters({ rangeDays })}
          icon={<CalendarDays className="size-3.5" />}
          options={[
            { value: 7, label: 'Last 7 days' },
            { value: 14, label: 'Last 14 days' },
            { value: 30, label: 'Last 30 days' },
          ]}
        />
        <Select<Segment>
          value={filters.segment}
          onChange={segment => setFilters({ segment })}
          icon={<Users className="size-3.5" />}
          options={[
            { value: 'all', label: 'All users' },
            { value: 'new', label: 'New users', description: 'First seen in the selected period' },
            { value: 'returning', label: 'Returning users' },
          ]}
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button
          onClick={onOpenSearch}
          className="hidden h-8 w-64 items-center gap-2 rounded-lg border border-line bg-subtle px-2.5 text-xs text-muted hover:text-fg xl:flex"
        >
          <Search className="size-3.5" />
          Search or jump to…
          <kbd className="ml-auto rounded border border-line bg-surface px-1.5 font-sans text-[10px]">⌘K</kbd>
        </button>
        <Tooltip content="Search (⌘K)">
          <button onClick={onOpenSearch} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-fg xl:hidden" aria-label="Search">
            <Search className="size-4" />
          </button>
        </Tooltip>
        <Tooltip content={theme === 'light' ? 'Dark mode' : 'Light mode'}>
          <button onClick={toggle} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-fg" aria-label="Toggle theme">
            {theme === 'light' ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </button>
        </Tooltip>
        <Tooltip content="3 new insights">
          <button className="relative grid size-8 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-fg" aria-label="Notifications">
            <Bell className="size-4" />
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500 ring-2 ring-surface" />
          </button>
        </Tooltip>
        <div className="ml-1 grid size-8 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-xs font-semibold text-white">
          TR
        </div>
      </div>
    </header>
  )
}
