import { Route, Routes } from 'react-router-dom'
import { AppShell } from '@/shell/AppShell'
import { HomePage } from '@/plugins/home/HomePage'
import { InsightDetailPage } from '@/plugins/insights/InsightDetailPage'
import { InsightsPage } from '@/plugins/insights/InsightsPage'
import { ComingSoon } from '@/plugins/placeholder/ComingSoon'
import { SessionReplayPage } from '@/plugins/sessions/SessionReplayPage'
import { SessionsPage } from '@/plugins/sessions/SessionsPage'

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="insights" element={<InsightsPage />} />
        <Route path="insights/:id" element={<InsightDetailPage />} />
        <Route path="sessions" element={<SessionsPage />} />
        <Route path="sessions/:id" element={<SessionReplayPage />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>
    </Routes>
  )
}
