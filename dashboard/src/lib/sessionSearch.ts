import type { SessionQuery } from '@/api/types'

const KEYWORDS: { words: string[]; apply: (q: SessionQuery) => void }[] = [
  { words: ['android'], apply: q => { q.platform = 'android' } },
  { words: ['ios', 'iphone'], apply: q => { q.platform = 'ios' } },
  { words: ['error', 'errors', 'failed'], apply: q => { q.signals = [...(q.signals ?? []), 'error'] } },
  { words: ['rage', 'frustrated', 'angry'], apply: q => { q.signals = [...(q.signals ?? []), 'rage'] } },
  { words: ['crash', 'crashed', 'crashes'], apply: q => { q.signals = [...(q.signals ?? []), 'crash'] } },
  { words: ['new'], apply: q => { q.newUsers = true } },
  { words: ['real', 'live'], apply: q => { q.realOnly = true } },
]

const STOP_WORDS = new Set(['users', 'user', 'with', 'in', 'on', 'who', 'the', 'and', 'sessions', 'session', 'of', 'a'])

/** Turns plain-language search into structured filters, e.g. “android users with errors in kyc”. */
export function interpretSearch(text: string): { query: SessionQuery; terms: string[] } {
  const query: SessionQuery = {}
  const terms: string[] = []
  for (const token of text.toLowerCase().split(/\s+/).filter(Boolean)) {
    const k = KEYWORDS.find(k => k.words.includes(token))
    if (k) k.apply(query)
    else if (!STOP_WORDS.has(token)) terms.push(token)
  }
  return { query, terms }
}
