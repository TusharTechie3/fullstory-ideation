import { NavLink } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'
import { cn } from '@/lib/utils'
import { NAV, SETTINGS, type NavItem } from './nav'

function Item({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      className={({ isActive }) =>
        cn(
          'group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors',
          isActive
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
            : 'text-muted hover:bg-subtle hover:text-fg',
        )
      }
    >
      <Icon className="size-4 shrink-0" />
      {item.label}
    </NavLink>
  )
}

export function Sidebar() {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-line bg-surface">
      <div className="flex h-14 items-center px-4">
        <Logo />
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
        {NAV.map(group => (
          <div key={group.group}>
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-wider text-muted/80 uppercase">{group.group}</div>
            <div className="space-y-0.5">
              {group.items.map(item => <Item key={item.path} item={item} />)}
            </div>
          </div>
        ))}
      </nav>
      <div className="space-y-3 border-t border-line p-3">
        <Item item={SETTINGS} />
        <div className="rounded-lg bg-gradient-to-br from-indigo-500/10 to-purple-500/10 p-3">
          <div className="text-xs font-semibold">See beyond clicks.</div>
          <div className="text-[11px] text-muted">Understand behaviour.</div>
        </div>
      </div>
    </aside>
  )
}
