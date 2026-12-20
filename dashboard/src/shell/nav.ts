import {
  Angry, Bell, CirclePlay, Flame, FormInput, Funnel, House, LayoutTemplate, MousePointerClick, Repeat,
  Settings, Sparkles, TriangleAlert, Waypoints, type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  description: string
  phase?: number
}

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Discover',
    items: [
      { path: '/', label: 'Home', icon: House, description: 'Key metrics and what needs attention' },
      { path: '/insights', label: 'Insights', icon: Sparkles, phase: 2, description: 'AI-ranked explanations of why users drop off, struggle or succeed' },
    ],
  },
  {
    group: 'Watch',
    items: [
      { path: '/sessions', label: 'Sessions', icon: CirclePlay, phase: 2, description: 'Search and replay privacy-safe user sessions' },
    ],
  },
  {
    group: 'Analyze',
    items: [
      { path: '/funnels', label: 'Funnels', icon: Funnel, phase: 3, description: 'Conversion between steps, drop-off reasons and drop-off sessions' },
      { path: '/journeys', label: 'Journeys', icon: Waypoints, phase: 4, description: 'How users really move between screens' },
      { path: '/screens', label: 'Screens', icon: LayoutTemplate, phase: 3, description: 'Views, time on screen, load time and exit rate' },
      { path: '/features', label: 'Features', icon: MousePointerClick, phase: 3, description: 'Most used and ignored features, adoption over time' },
      { path: '/heatmaps', label: 'Heatmaps', icon: Flame, phase: 3, description: 'Where users tap, rage-tap and how far they scroll' },
      { path: '/forms', label: 'Forms', icon: FormInput, phase: 3, description: 'Field-level struggle and abandonment — without reading values' },
      { path: '/retention', label: 'Retention', icon: Repeat, phase: 4, description: 'Who comes back, and which features make them stay' },
    ],
  },
  {
    group: 'Monitor',
    items: [
      { path: '/frustration', label: 'Frustration', icon: Angry, phase: 4, description: 'Rage, dead and error taps ranked by impact' },
      { path: '/quality', label: 'Quality', icon: TriangleAlert, phase: 4, description: 'Crashes, ANRs, slow and failing APIs by release' },
      { path: '/alerts', label: 'Alerts', icon: Bell, phase: 4, description: 'Anomaly detection and notifications to Slack or email' },
    ],
  },
]

export const SETTINGS: NavItem = {
  path: '/settings', label: 'Settings', icon: Settings, phase: 5,
  description: 'Privacy centre, SDK setup, team, SSO and audit log',
}

export const ALL_NAV: NavItem[] = [...NAV.flatMap(g => g.items), SETTINGS]
