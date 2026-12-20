import { Command } from 'cmdk'
import { Moon, Search, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '@/lib/theme'
import { ALL_NAV } from './nav'

export function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  const run = (fn: () => void) => {
    onOpenChange(false)
    fn()
  }

  const itemClass = 'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm aria-selected:bg-subtle'

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command menu"
      overlayClassName="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
      contentClassName="fixed top-[18%] left-1/2 z-50 w-[560px] -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
    >
      <div className="flex items-center gap-2 border-b border-line px-4">
        <Search className="size-4 text-muted" />
        <Command.Input placeholder="Search pages, insights, actions…" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
      </div>
      <Command.List className="max-h-80 overflow-y-auto p-2">
        <Command.Empty className="py-8 text-center text-sm text-muted">No results.</Command.Empty>
        <Command.Group heading="Go to" className="text-xs text-muted [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5">
          {ALL_NAV.map(item => {
            const Icon = item.icon
            return (
              <Command.Item key={item.path} value={`${item.label} ${item.description}`} onSelect={() => run(() => navigate(item.path))} className={itemClass}>
                <Icon className="size-4 text-muted" />
                <span className="text-fg">{item.label}</span>
                <span className="truncate text-xs text-muted">{item.description}</span>
              </Command.Item>
            )
          })}
        </Command.Group>
        <Command.Group heading="Actions" className="text-xs text-muted [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5">
          <Command.Item value="toggle theme dark light" onSelect={() => run(toggle)} className={itemClass}>
            {theme === 'light' ? <Moon className="size-4 text-muted" /> : <Sun className="size-4 text-muted" />}
            <span className="text-fg">Switch to {theme === 'light' ? 'dark' : 'light'} mode</span>
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  )
}
