import type { Filters, HomeData, InsightDetail, SessionDetail, SessionQuery, SessionSummary } from './types'
import { buildHome } from './demo/home'
import { listInsights } from './demo/insights'
import { getSession, listSessions } from './demo/sessions'

/** Every dashboard page talks to this interface only; swap the implementation for the real backend later. */
export interface PerceptraApi {
  getHome(filters: Filters): Promise<HomeData>
  listInsights(filters: Filters): Promise<InsightDetail[]>
  getInsight(id: string, filters: Filters): Promise<InsightDetail | null>
  listSessions(query: SessionQuery): Promise<SessionSummary[]>
  getSession(id: string): Promise<SessionDetail | null>
}

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))

const demoApi: PerceptraApi = {
  async getHome(filters) {
    await delay(300)
    return buildHome(filters)
  },
  async listInsights(filters) {
    await delay(250)
    return listInsights(filters)
  },
  async getInsight(id, filters) {
    await delay(200)
    return listInsights(filters).find(i => i.id === id) ?? null
  },
  async listSessions(query) {
    await delay(200)
    return listSessions(query)
  },
  async getSession(id) {
    await delay(250)
    return getSession(id)
  },
}

export const api: PerceptraApi = demoApi
