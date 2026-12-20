import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Filters, SessionQuery } from './types'

export function useHome(filters: Filters) {
  return useQuery({
    queryKey: ['home', filters],
    queryFn: () => api.getHome(filters),
    placeholderData: keepPreviousData,
  })
}

export function useInsights(filters: Filters) {
  return useQuery({ queryKey: ['insights', filters], queryFn: () => api.listInsights(filters), placeholderData: keepPreviousData })
}

export function useInsight(id: string, filters: Filters) {
  return useQuery({ queryKey: ['insight', id, filters], queryFn: () => api.getInsight(id, filters), placeholderData: keepPreviousData })
}

export function useSessions(query: SessionQuery) {
  return useQuery({ queryKey: ['sessions', query], queryFn: () => api.listSessions(query), placeholderData: keepPreviousData })
}

export function useSession(id: string) {
  return useQuery({ queryKey: ['session', id], queryFn: () => api.getSession(id), staleTime: Infinity })
}
