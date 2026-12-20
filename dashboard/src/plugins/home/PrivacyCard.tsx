import { Lock, MapPin, ShieldCheck, Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardHeader } from '@/components/ui/card'
import type { PrivacyStats } from '@/api/types'
import { fmtCompact } from '@/lib/utils'

export function PrivacyCard({ privacy }: { privacy: PrivacyStats }) {
  const stats = [
    { label: 'Sessions recorded', value: fmtCompact(privacy.sessionsRecorded) },
    { label: 'Text fields masked on device', value: fmtCompact(privacy.fieldsMasked) },
    { label: 'PIN / OTP / card fields blocked', value: fmtCompact(privacy.elementsBlocked) },
  ]
  return (
    <Card>
      <CardHeader
        title="Privacy & compliance"
        subtitle="Protection applied on the device, before data leaves the phone"
        icon={<ShieldCheck className="size-4 text-emerald-600" />}
        action={<Link to="/settings" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">Privacy centre →</Link>}
      />
      <div className="px-5 pb-5">
        <div className="flex items-center gap-4 rounded-xl bg-emerald-500/8 p-4 ring-1 ring-emerald-500/20">
          <span className="grid size-11 place-items-center rounded-full bg-emerald-500 text-white">
            <Lock className="size-5" />
          </span>
          <div>
            <div className="text-2xl font-semibold text-emerald-700 tabular dark:text-emerald-400">{privacy.piiStored}</div>
            <div className="text-xs text-muted">personal or financial values stored — names, numbers, PINs and balances never leave the phone</div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {stats.map(s => (
            <div key={s.label} className="rounded-lg bg-subtle p-3">
              <div className="text-lg font-semibold tabular">{s.value}</div>
              <div className="text-[11px] leading-snug text-muted">{s.label}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" /> Data region: {privacy.region}</span>
          <span className="inline-flex items-center gap-1.5"><Timer className="size-3.5" /> Auto-delete after {privacy.retentionDays} days</span>
        </div>
      </div>
    </Card>
  )
}
