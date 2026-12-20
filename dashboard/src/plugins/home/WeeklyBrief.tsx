import { Bot } from 'lucide-react'
import { Card } from '@/components/ui/card'

export function WeeklyBrief({ paragraphs, rangeDays }: { paragraphs: string[]; rangeDays: number }) {
  return (
    <div className="h-full rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-fuchsia-500 p-px">
      <Card className="flex h-full flex-col border-0 p-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 text-white">
            <Bot className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">AI brief</h3>
            <p className="text-xs text-muted">Last {rangeDays} days, in plain words</p>
          </div>
        </div>
        <div className="mt-4 flex-1 space-y-3 text-[13px] leading-relaxed">
          {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <p className="mt-4 border-t border-line pt-3 text-[11px] text-muted">
          Generated from aggregated behaviour data. No personal data is sent to the model.
        </p>
      </Card>
    </div>
  )
}
