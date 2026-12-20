import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface SelectOption<T extends string | number> {
  value: T
  label: string
  description?: string
}

export function Select<T extends string | number>({
  value, options, onChange, icon, className,
}: {
  value: T
  options: SelectOption<T>[]
  onChange: (v: T) => void
  icon?: ReactNode
  className?: string
}) {
  const current = options.find(o => o.value === value)
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className={cn(
          'inline-flex h-8 shrink-0 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium whitespace-nowrap hover:bg-subtle focus-visible:outline-2 focus-visible:outline-indigo-500',
          className,
        )}
      >
        {icon && <span className="text-muted">{icon}</span>}
        {current?.label}
        <ChevronDown className="size-3.5 text-muted" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className="z-50 min-w-48 rounded-xl border border-line bg-surface p-1 text-xs shadow-lg"
        >
          {options.map(o => (
            <DropdownMenu.Item
              key={String(o.value)}
              onSelect={() => onChange(o.value)}
              className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 outline-none data-[highlighted]:bg-subtle"
            >
              <Check className={cn('mt-0.5 size-3.5 text-indigo-600', o.value !== value && 'invisible')} />
              <div>
                <div className="font-medium">{o.label}</div>
                {o.description && <div className="text-muted">{o.description}</div>}
              </div>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
