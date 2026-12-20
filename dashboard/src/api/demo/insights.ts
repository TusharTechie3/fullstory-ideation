import { fmtDate } from '@/lib/utils'
import type { Filters, InsightDetail } from '../types'
import { dataset, pick, releaseDate } from './dataset'
import { buildHome } from './home'

const DETECTED: Record<string, string> = {
  'kyc-pan-error': '7 days ago',
  'pay-now-rage': '3 days ago',
  'autopay-adoption': '6 days ago',
  'statement-500': '2 days ago',
}

export function listInsights(f: Filters): InsightDetail[] {
  const home = buildHome(f)
  const days = dataset().slice(-21)
  const series = (fn: (m: ReturnType<typeof pick>, i: number) => number) =>
    days.map((d, i) => ({ date: fmtDate(d.date), value: fn(pick(d, f.platform), i) }))
  const kycSeries = series(m => m.kycDone / m.kycStarted)
  const before = kycSeries.slice(0, 12).reduce((a, p) => a + p.value, 0) / 12
  const after = kycSeries.slice(-8).reduce((a, p) => a + p.value, 0) / 8
  const release = fmtDate(releaseDate())

  return home.insights.map((insight): InsightDetail => {
    const common = { ...insight, status: 'open' as const, detectedAgo: DETECTED[insight.id] ?? 'today' }
    switch (insight.id) {
      case 'kyc-pan-error':
        return {
          ...common,
          metric: { label: 'KYC completion', before, after, format: 'percent' },
          affectedUsers: 9100,
          confidence: '99.9% (p < 0.001, n = 38k)',
          trend: kycSeries,
          releaseDate: release,
          drivers: {
            title: 'What’s different about users who abandoned KYC',
            affectedLabel: 'Abandoned KYC',
            baselineLabel: 'Completed KYC',
            items: [
              { label: 'Saw “Invalid PAN format” 2+ times', affected: 0.41, baseline: 0.06 },
              { label: 'Rage-tapped “Verify PAN”', affected: 0.28, baseline: 0.03 },
              { label: 'Opened Help from PAN screen', affected: 0.22, baseline: 0.05 },
              { label: 'Typed PAN in lowercase', affected: 0.36, baseline: 0.09 },
              { label: 'Android 13', affected: 0.47, baseline: 0.31 },
              { label: 'Slow network (< 2 Mbps)', affected: 0.18, baseline: 0.16 },
            ],
          },
          where: {
            steps: home.funnel.steps.slice(2),
            highlight: 1,
            note: 'PAN number field: re-typed 3.1× more often by abandoners; 62% of abandoners last touched this field.',
          },
          recommendations: [
            { title: 'Auto-uppercase the PAN field', detail: '36% of abandoners typed lowercase letters, which v5.3’s stricter validation rejects. Convert input to uppercase as the user types.', impact: 'Recovers ~70% of lost completions' },
            { title: 'Show inline format hints', detail: 'Validate each character live (5 letters · 4 digits · 1 letter) instead of failing after submit.', impact: 'Fewer failed submissions' },
            { title: 'Relax server-side validation', detail: 'Trim spaces and normalise case on the server before validating against NSDL.', impact: 'Safety net for older app versions' },
          ],
        }
      case 'pay-now-rage':
        return {
          ...common,
          metric: { label: 'Bank screen load time (p75)', before: 1400, after: 2800, format: 'ms' },
          affectedUsers: 2300,
          confidence: '97% (p = 0.004, n = 21k)',
          trend: series((_, i) => 1300 + i * 70 + (i % 3) * 80),
          drivers: {
            title: 'What’s different about payments with rage taps',
            affectedLabel: 'With rage taps',
            baselineLabel: 'Without',
            items: [
              { label: 'Bank screen took > 2.5 s', affected: 0.74, baseline: 0.18 },
              { label: 'Mobile data (4G/3G)', affected: 0.81, baseline: 0.55 },
              { label: 'Payment failed or timed out', affected: 0.17, baseline: 0.08 },
              { label: 'Amount above ₹2,000', affected: 0.33, baseline: 0.29 },
            ],
          },
          where: { steps: [{ label: 'Pay started', users: 100 }, { label: 'Confirm', users: 92 }, { label: 'PIN entered', users: 84 }, { label: 'Paid', users: 81 }], highlight: 2, note: 'Users tap “Pay now” 3–6 times while the spinner shows; some taps are treated as cancellations.' },
          recommendations: [
            { title: 'Disable “Pay now” after the first tap', detail: 'Show progress inside the button and ignore further taps.', impact: 'Removes duplicate attempts' },
            { title: 'Show a full-screen “Connecting to bank” step', detail: 'Explain the wait and show the bank name and logo.', impact: '+9% payment success in similar apps' },
          ],
        }
      case 'autopay-adoption':
        return {
          ...common,
          metric: { label: 'Weekly new Autopay users', before: 4800, after: 5660, format: 'count' },
          affectedUsers: 5660,
          confidence: '95% (p = 0.02)',
          trend: series((_, i) => 640 + (i > 12 ? 120 : 0) + (i % 4) * 15),
          releaseDate: release,
          drivers: {
            title: 'How the new shortcut changed Autopay discovery',
            affectedLabel: 'After v5.3',
            baselineLabel: 'Before v5.3',
            items: [
              { label: 'Started Autopay from home shortcut', affected: 0.58, baseline: 0 },
              { label: 'Completed setup in < 1 min', affected: 0.71, baseline: 0.52 },
              { label: 'Enabled debit reminders', affected: 0.64, baseline: 0.48 },
            ],
          },
          where: { steps: [{ label: 'Home', users: 100 }, { label: 'Autopay', users: 14 }, { label: 'Setup', users: 11 }, { label: 'Active', users: 9 }], highlight: 1, note: 'Users who set up Autopay in week one retain 2.1× better at day 30.' },
          recommendations: [
            { title: 'Promote Autopay after first bill payment', detail: 'Users who just paid a bill are 3× more likely to set up Autopay.', impact: '+1.2k Autopay users / week' },
          ],
        }
      default:
        return {
          ...common,
          metric: { label: 'Statement download success (Android 10)', before: 0.99, after: 0.86, format: 'percent' },
          affectedUsers: 410,
          confidence: '99% (p < 0.001)',
          trend: series((_, i) => (i > 18 ? 0.86 : 0.99 - (i % 2) * 0.004)),
          drivers: {
            title: 'What’s different about failed downloads',
            affectedLabel: 'Failed',
            baselineLabel: 'Succeeded',
            items: [
              { label: 'Android 10', affected: 0.92, baseline: 0.07 },
              { label: 'Statement > 5 MB', affected: 0.64, baseline: 0.21 },
              { label: 'Retried download', affected: 0.88, baseline: 0.04 },
            ],
          },
          where: { steps: [{ label: 'Statements', users: 100 }, { label: 'Download', users: 61 }, { label: 'PDF opened', users: 52 }], highlight: 2, note: 'GET /statements/{id}/pdf returns HTTP 500; a retry crashes the app (PdfRenderer closed).' },
          recommendations: [
            { title: 'Fix PdfRenderer lifecycle on Android 10', detail: 'Renderer is closed before the retry re-opens it.', impact: 'Eliminates the crash' },
            { title: 'Investigate 500s for large statements', detail: 'Failures correlate with PDFs above 5 MB — likely a gateway timeout.', impact: '14% fewer failed downloads' },
          ],
        }
    }
  })
}
