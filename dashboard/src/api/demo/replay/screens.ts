import type { WireNode } from '@perceptra/player'
import { H, W } from './builder'

/** PaySure Bank app screens, expressed as recorded UI nodes (masked exactly as the SDK would). */

export const C = {
  brand: '#059669', brandDark: '#047857', brandSoft: '#ecfdf5', ink: '#0f172a', muted: '#64748b',
  line: '#e2e8f0', bg: '#f8fafc', white: '#ffffff', red: '#dc2626', redSoft: '#fef2f2',
}

let auto = 1000
type S = Partial<WireNode>

const base = (type: WireNode['type'], x: number, y: number, w: number, h: number, s: S): WireNode => {
  const { id, ...rest } = s
  return { id: id ?? auto++, p: 0, type, x, y, w, h, ...rest }
}

const box = (x: number, y: number, w: number, h: number, s: S = {}) => base('container', x, y, w, h, s)
const txt = (x: number, y: number, w: number, h: number, text: string, s: S = {}) => base('text', x, y, w, h, { text, fs: 14, fg: C.ink, ...s })
const mask = (x: number, y: number, w: number, h: number, len: number, s: S = {}) => base('text', x, y, w, h, { len, m: 1, fs: 14, fg: C.ink, ...s })
const btn = (x: number, y: number, w: number, h: number, text: string, s: S = {}) =>
  base('button', x, y, w, h, { text, bg: C.brand, fg: C.white, r: 14, fs: 16, fw: 600, al: 'c', ...s })
const field = (x: number, y: number, w: number, h: number, len: number, s: S = {}) =>
  base('input', x, y, w, h, { len, m: 1, bc: C.line, r: 12, bg: C.white, fs: 16, ...s })
const icon = (x: number, y: number, w: number, h: number, glyph: string, s: S = {}) => base('icon', x, y, w, h, { text: glyph, fs: 20, fg: C.ink, ...s })
const image = (x: number, y: number, w: number, h: number, s: S = {}) => base('image', x, y, w, h, { r: 18, ...s })

const root = (bg = C.white) => box(0, 0, W, H, { id: 1, bg })
const reset = () => { auto = 1000 }

function topBar(title: string, backId: number, extra: WireNode[] = []): WireNode[] {
  return [
    icon(12, 50, 40, 40, '←', { id: backId, fs: 22 }),
    txt(60, 58, 260, 24, title, { fs: 17, fw: 600 }),
    ...extra,
  ]
}

function progress(step: number): WireNode[] {
  return [
    txt(24, 100, 200, 18, `Step ${step} of 3`, { fs: 12, fg: C.brand, fw: 600 }),
    box(24, 124, 345, 6, { bg: C.line, r: 3 }),
    box(24, 124, 115 * step, 6, { bg: C.brand, r: 3 }),
  ]
}

export function kycStart(): WireNode[] {
  reset()
  const steps = [
    { glyph: '💳', title: 'PAN card', sub: 'Permanent Account Number', state: 'Next' },
    { glyph: '🆔', title: 'Aadhaar', sub: 'Address verification', state: 'Pending' },
    { glyph: '🤳', title: 'Selfie', sub: 'Quick face match', state: 'Pending' },
  ]
  return [
    root(),
    ...topBar('Account setup', 2),
    ...progress(1),
    txt(24, 150, 345, 34, 'Complete your KYC', { fs: 26, fw: 700 }),
    txt(24, 190, 345, 20, 'Takes about 2 minutes. Keep your PAN card ready.', { fs: 14, fg: C.muted }),
    ...steps.flatMap((s, i) => {
      const y = 232 + i * 80
      return [
        box(24, y, 345, 68, { bg: C.white, r: 16, bc: C.line }),
        box(40, y + 16, 36, 36, { bg: C.brandSoft, r: 18 }),
        icon(40, y + 16, 36, 36, s.glyph, { fs: 18 }),
        txt(88, y + 14, 180, 20, s.title, { fs: 15, fw: 600 }),
        txt(88, y + 36, 200, 16, s.sub, { fs: 12, fg: C.muted }),
        txt(290, y + 24, 64, 20, s.state, { fs: 12, fw: 600, fg: i === 0 ? C.brand : C.muted, al: 'r' }),
      ]
    }),
    image(24, 482, 345, 200, { bg: 'linear-gradient(135deg,#ecfdf5,#d1fae5)' }),
    btn(24, 740, 345, 54, 'Start KYC', { id: 20 }),
    txt(24, 806, 345, 18, '🔒 Your details are encrypted end to end', { fs: 12, fg: C.muted, al: 'c' }),
  ]
}

export const PAN = { input: 30, verify: 31, error: 32, help: 33, back: 34, hint: 35 }

export function kycPan(len: number): WireNode[] {
  reset()
  return [
    root(),
    ...topBar('Verify PAN', PAN.back, [
      box(337, 50, 40, 40, { bg: C.bg, r: 20 }),
      icon(337, 50, 40, 40, '?', { id: PAN.help, fs: 18, fw: 700, fg: C.brand }),
    ]),
    ...progress(1),
    txt(24, 150, 345, 34, 'Verify your PAN', { fs: 26, fw: 700 }),
    txt(24, 190, 345, 20, 'Enter the 10-character PAN exactly as on your card', { fs: 14, fg: C.muted }),
    image(24, 228, 345, 180, { bg: 'linear-gradient(135deg,#ecfdf5,#a7f3d0)' }),
    txt(24, 428, 200, 18, 'PAN number', { fs: 13, fw: 600 }),
    field(24, 452, 345, 56, len, { id: PAN.input }),
    txt(24, 516, 345, 18, 'Format: 5 letters, 4 digits, 1 letter', { id: PAN.hint, fs: 12, fg: C.muted }),
    txt(24, 556, 200, 18, 'Name as per PAN', { fs: 13, fw: 600 }),
    field(24, 580, 345, 56, 14, { bg: C.bg }),
    btn(24, 740, 345, 54, 'Verify PAN', { id: PAN.verify }),
  ]
}

export const panError = () => txt(24, 516, 345, 18, 'Invalid PAN format. Please check and try again.', { id: PAN.error, fs: 12, fg: C.red, fw: 500 })

export const HELP = { back: 40, faq: 41, answer: 45 }

export function help(): WireNode[] {
  reset()
  const faqs = ['Why is my PAN showing as invalid?', 'What documents do I need for KYC?', 'How long does verification take?', 'Can I update my name later?', 'Is my data safe with PaySure?']
  return [
    root(C.bg),
    ...topBar('Help centre', HELP.back),
    field(24, 104, 345, 48, 0, { bg: C.white }),
    txt(40, 118, 250, 20, '🔍  Search help articles', { fs: 14, fg: C.muted }),
    txt(24, 172, 300, 20, 'Popular questions', { fs: 15, fw: 600 }),
    ...faqs.flatMap((q, i) => {
      const y = 204 + i * 64
      return [
        box(24, y, 345, 54, { id: i === 0 ? HELP.faq : undefined, bg: C.white, r: 14, bc: C.line }),
        txt(40, y + 17, 290, 20, q, { fs: 14, fw: 500 }),
        icon(330, y + 12, 30, 30, '›', { fs: 20, fg: C.muted }),
      ]
    }),
    box(24, 740, 345, 54, { bg: C.brandSoft, r: 14 }),
    txt(24, 757, 345, 20, '💬  Chat with us', { fs: 15, fw: 600, fg: C.brandDark, al: 'c' }),
  ]
}

export const helpAnswer = () => [
  box(24, 262, 345, 70, { id: HELP.answer, bg: C.brandSoft, r: 12 }),
  txt(36, 272, 321, 18, 'Enter your PAN in CAPITAL letters, without', { id: HELP.answer + 1, fs: 13, fg: C.brandDark }),
  txt(36, 292, 321, 18, 'spaces, exactly as printed on the card.', { id: HELP.answer + 2, fs: 13, fg: C.brandDark }),
]

export const HOME = { pay: 60, scan: 61, bills: 62, autopay: 63, statements: 70 }

export function home(): WireNode[] {
  reset()
  const actions = [
    { id: HOME.pay, glyph: '↗', label: 'Pay' },
    { id: HOME.scan, glyph: '⌗', label: 'Scan' },
    { id: HOME.bills, glyph: '🧾', label: 'Bills' },
    { id: HOME.autopay, glyph: '🔁', label: 'Autopay' },
  ]
  return [
    root(C.bg),
    box(24, 50, 44, 44, { bg: '#d1fae5', r: 22 }),
    mask(36, 62, 20, 20, 2, { fs: 16, fw: 700, fg: C.brandDark }),
    txt(80, 50, 200, 18, 'Good evening', { fs: 12, fg: C.muted }),
    mask(80, 70, 160, 22, 12, { fs: 17, fw: 700 }),
    icon(337, 52, 40, 40, '🔔', { fs: 18 }),
    box(24, 112, 345, 150, { id: 50, bg: C.brandDark, r: 22, sh: true }),
    txt(44, 132, 200, 18, 'Total balance', { p: 50, fs: 13, fg: '#a7f3d0' }),
    mask(44, 156, 220, 36, 12, { p: 50, fs: 28, fw: 700, fg: C.white }),
    mask(44, 204, 140, 18, 12, { p: 50, fs: 12, fg: '#d1fae5' }),
    txt(250, 222, 100, 18, 'Details →', { p: 50, fs: 13, fw: 600, fg: C.white, al: 'r' }),
    ...actions.flatMap((a, i) => {
      const x = 24 + i * 89
      return [
        box(x, 284, 79, 88, { id: a.id, bg: C.white, r: 18, bc: C.line }),
        box(x + 20, 296, 40, 40, { bg: C.brandSoft, r: 20 }),
        icon(x + 20, 296, 40, 40, a.glyph, { fs: 18, fg: C.brandDark, fw: 700 }),
        txt(x, 344, 79, 18, a.label, { fs: 12, fw: 600, al: 'c' }),
      ]
    }),
    txt(24, 396, 220, 22, 'Recent transactions', { fs: 16, fw: 700 }),
    txt(260, 398, 109, 18, 'Statements →', { id: HOME.statements, fs: 13, fw: 600, fg: C.brand, al: 'r' }),
    ...Array.from({ length: 5 }, (_, i) => {
      const y = 430 + i * 66
      return [
        box(24, y, 345, 58, { bg: C.white, r: 14 }),
        box(36, y + 11, 36, 36, { bg: C.bg, r: 18 }),
        mask(84, y + 10, 160, 20, [6, 9, 5, 11, 7][i], { fs: 14, fw: 600 }),
        mask(84, y + 32, 120, 16, 10, { fs: 11, fg: C.muted }),
        mask(270, y + 19, 86, 20, 7, { fs: 14, fw: 600, fg: i === 2 ? C.brand : C.red, al: 'r' }),
      ]
    }).flat(),
    box(0, 780, W, 72, { bg: C.white, bc: C.line }),
    ...['Home', 'Pay', 'Cards', 'Profile'].flatMap((l, i) => [
      icon(20 + i * 92, 790, 70, 26, ['⌂', '↗', '▭', '◯'][i], { fs: 18, fg: i === 0 ? C.brand : C.muted }),
      txt(20 + i * 92, 816, 70, 16, l, { fs: 11, fw: 600, fg: i === 0 ? C.brand : C.muted, al: 'c' }),
    ]),
  ]
}

export const UPI = { amount: 80, proceed: 81, payNow: 90, overlay: 91, done: 95 }

export function upiPay(): WireNode[] {
  reset()
  return [
    root(),
    ...topBar('Send money', 2),
    box(24, 104, 345, 76, { bg: C.bg, r: 16 }),
    box(40, 120, 44, 44, { bg: '#e0e7ff', r: 22 }),
    mask(96, 122, 150, 20, 11, { fs: 15, fw: 600 }),
    mask(96, 146, 180, 16, 16, { fs: 12, fg: C.muted }),
    txt(24, 214, 345, 18, 'Enter amount', { fs: 13, fg: C.muted, al: 'c' }),
    field(72, 238, 249, 72, 0, { id: UPI.amount, fs: 34, fw: 700, bc: 'transparent', al: 'c' }),
    box(96, 312, 201, 2, { bg: C.line }),
    field(24, 350, 345, 50, 0, { bg: C.bg, bc: C.bg }),
    txt(40, 365, 200, 20, 'Add a note (optional)', { fs: 14, fg: C.muted }),
    btn(24, 740, 345, 54, 'Proceed', { id: UPI.proceed }),
  ]
}

export function upiConfirm(): WireNode[] {
  reset()
  const rows = ['To', 'UPI ID', 'Amount', 'From account']
  return [
    root(C.bg),
    ...topBar('Confirm payment', 2),
    box(24, 110, 345, 250, { bg: C.white, r: 20, sh: true }),
    ...rows.flatMap((r, i) => [
      txt(44, 134 + i * 54, 120, 18, r, { fs: 13, fg: C.muted }),
      mask(190, 134 + i * 54, 160, 20, [11, 16, 7, 12][i], { fs: 14, fw: 600, al: 'r' }),
    ]),
    txt(24, 384, 345, 36, 'You will be asked for your UPI PIN on the next screen.', { fs: 13, fg: C.muted }),
    btn(24, 740, 345, 54, 'Pay now', { id: UPI.payNow }),
  ]
}

export const payOverlay = (): WireNode[] => [
  box(0, 0, W, H, { id: UPI.overlay, bg: 'rgba(15,23,42,0.35)' }),
  box(76, 340, 241, 150, { id: UPI.overlay + 1, bg: C.white, r: 20, sh: true }),
  base('progress', 172, 362, 48, 48, { id: UPI.overlay + 2, fg: C.brand }),
  txt(76, 428, 241, 20, 'Connecting to your bank…', { id: UPI.overlay + 3, fs: 14, fw: 600, al: 'c' }),
  txt(76, 452, 241, 18, 'Please don’t press back', { id: UPI.overlay + 4, fs: 12, fg: C.muted, al: 'c' }),
]

export function upiPin(): WireNode[] {
  reset()
  return [root('#0f172a'), base('blocked', 0, 0, W, H, { id: 3 })]
}

export function success(title: string, subtitle: string): WireNode[] {
  reset()
  return [
    root(),
    box(136, 200, 120, 120, { bg: '#d1fae5', r: 60 }),
    icon(136, 200, 120, 120, '✓', { fs: 56, fw: 700, fg: C.brand }),
    txt(24, 350, 345, 30, title, { fs: 22, fw: 700, al: 'c' }),
    txt(24, 388, 345, 20, subtitle, { fs: 14, fg: C.muted, al: 'c' }),
    box(24, 440, 345, 130, { bg: C.bg, r: 18 }),
    mask(110, 466, 173, 30, 9, { fs: 24, fw: 700, al: 'c' }),
    mask(96, 512, 201, 18, 18, { fs: 12, fg: C.muted, al: 'c' }),
    btn(24, 740, 345, 54, 'Done', { id: UPI.done }),
  ]
}

export const AUTOPAY = { setup: 100, amount: 103, remind: 101, confirm: 102 }

export function autopay(): WireNode[] {
  reset()
  return [
    root(C.bg),
    ...topBar('Autopay', 2),
    box(24, 104, 345, 170, { bg: C.brandDark, r: 22 }),
    txt(44, 128, 300, 26, 'Never miss a bill again', { p: 0, fs: 20, fw: 700, fg: C.white }),
    txt(44, 160, 300, 18, 'Automate bills, SIPs and subscriptions.', { fs: 13, fg: '#a7f3d0' }),
    btn(44, 204, 170, 46, 'Set up autopay', { id: AUTOPAY.setup, bg: C.white, fg: C.brandDark, fs: 14 }),
    txt(24, 300, 300, 22, 'Active mandates', { fs: 16, fw: 700 }),
    ...[0, 1].flatMap(i => [
      box(24, 334 + i * 70, 345, 60, { bg: C.white, r: 14 }),
      mask(44, 346 + i * 70, 150, 18, 10, { fs: 14, fw: 600 }),
      mask(44, 368 + i * 70, 110, 14, 12, { fs: 11, fg: C.muted }),
      mask(270, 356 + i * 70, 80, 18, 6, { fs: 14, fw: 600, al: 'r' }),
    ]),
  ]
}

export function autopaySetup(): WireNode[] {
  reset()
  return [
    root(),
    ...topBar('New autopay', 2),
    txt(24, 110, 200, 18, 'Biller', { fs: 13, fw: 600 }),
    field(24, 134, 345, 56, 15, { bg: C.bg }),
    txt(24, 210, 200, 18, 'Maximum amount', { fs: 13, fw: 600 }),
    field(24, 234, 345, 56, 0, { id: AUTOPAY.amount }),
    txt(24, 310, 200, 18, 'Frequency', { fs: 13, fw: 600 }),
    ...['Weekly', 'Monthly', 'Yearly'].flatMap((f, i) => [
      box(24 + i * 117, 334, 109, 44, { bg: i === 1 ? C.brandSoft : C.white, r: 12, bc: i === 1 ? C.brand : C.line }),
      txt(24 + i * 117, 346, 109, 20, f, { fs: 14, fw: 600, fg: i === 1 ? C.brandDark : C.ink, al: 'c' }),
    ]),
    box(24, 402, 345, 64, { bg: C.bg, r: 14 }),
    txt(40, 424, 240, 20, 'Remind me before each debit', { fs: 14, fw: 500 }),
    base('switch', 311, 418, 44, 26, { id: AUTOPAY.remind, checked: false, bg: C.brand }),
    btn(24, 740, 345, 54, 'Confirm autopay', { id: AUTOPAY.confirm }),
  ]
}

export const STATEMENTS = { first: 110, toast: 120 }

export function statements(): WireNode[] {
  reset()
  const months = ['November 2026', 'October 2026', 'September 2026', 'August 2026', 'July 2026', 'June 2026']
  return [
    root(C.bg),
    ...topBar('Statements', 2),
    mask(24, 104, 220, 18, 16, { fs: 13, fg: C.muted }),
    ...months.flatMap((m, i) => {
      const y = 136 + i * 70
      return [
        box(24, y, 345, 60, { bg: C.white, r: 14 }),
        box(36, y + 12, 36, 36, { bg: '#fee2e2', r: 10 }),
        txt(36, y + 21, 36, 18, 'PDF', { fs: 10, fw: 700, fg: C.red, al: 'c' }),
        txt(84, y + 12, 200, 20, m, { fs: 14, fw: 600 }),
        mask(84, y + 34, 140, 14, 14, { fs: 11, fg: C.muted }),
        icon(321, y + 12, 36, 36, '⤓', { id: i === 0 ? STATEMENTS.first : undefined, fs: 20, fg: C.brand, bg: C.brandSoft, r: 18 }),
      ]
    }),
  ]
}

export const statementToast = (): WireNode[] => [
  box(24, 700, 345, 56, { id: STATEMENTS.toast, bg: '#0f172a', r: 14, sh: true }),
  txt(44, 718, 305, 20, '⚠  Couldn’t download statement. Try again.', { id: STATEMENTS.toast + 1, fs: 13, fw: 500, fg: C.white }),
]
