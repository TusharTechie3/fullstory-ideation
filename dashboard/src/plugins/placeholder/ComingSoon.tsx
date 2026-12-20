import { ArrowLeft, Construction } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ALL_NAV } from '@/shell/nav'

export function ComingSoon() {
  const { pathname } = useLocation()
  const item = ALL_NAV.find(n => n.path !== '/' && pathname.startsWith(n.path))
  const Icon = item?.icon ?? Construction

  return (
    <div className="grid h-full place-items-center p-6">
      <Card className="max-w-md p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 text-white">
          <Icon className="size-6" />
        </span>
        <h1 className="mt-4 text-lg font-semibold">{item?.label ?? 'Coming soon'}</h1>
        <p className="mt-1.5 text-sm text-muted">{item?.description}</p>
        {item?.phase && <Badge tone="indigo" className="mt-4">Arriving in build phase {item.phase}</Badge>}
        <div className="mt-6">
          <Link to="/"><Button><ArrowLeft className="size-3.5" /> Back to Home</Button></Link>
        </div>
      </Card>
    </div>
  )
}
