import type { WireRecord } from '@perceptra/player'
import type { Signal } from '../../types'
import { ScriptBuilder } from './builder'
import {
  AUTOPAY, autopay, autopaySetup, help, HELP, helpAnswer, home, HOME, kycPan, kycStart, PAN, panError, payOverlay,
  statements, STATEMENTS, statementToast, success, UPI, upiConfirm, upiPay, upiPin, C,
} from './screens'

export type ScenarioId = 'kyc-pan-error' | 'pay-rage' | 'autopay-success' | 'statement-crash'

export interface Scenario {
  id: ScenarioId
  reason: string
  screens: string[]
  signals: Signal[]
  aiSummary: string
  insightId?: string
  relevance: number
  script: (b: ScriptBuilder) => void
}

function verifyAttempt(b: ScriptBuilder, firstError: boolean) {
  b.tap(PAN.verify).update(PAN.verify, { text: 'Verifying…', op: 0.75 })
    .network('POST', '/v1/kyc/pan/verify', 422, 820).wait(820)
    .update(PAN.verify, { text: 'Verify PAN', op: 1 })
    .update(PAN.input, { bc: C.red })
  if (firstError) b.remove(PAN.hint).add(panError())
  b.error('Invalid PAN format', 'kyc/pan')
}

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  'kyc-pan-error': {
    id: 'kyc-pan-error',
    reason: 'PAN error ×2, rage-tapped Verify, then left KYC',
    screens: ['kyc/start', 'kyc/pan', 'help', 'kyc/pan'],
    signals: ['error', 'rage'],
    insightId: 'kyc-pan-error',
    relevance: 0.97,
    aiSummary:
      'New user started KYC and entered their PAN twice. Both attempts were rejected with “Invalid PAN format” (HTTP 422). They rage-tapped “Verify PAN” four times, opened Help, read “Why is my PAN showing as invalid?”, returned to the PAN screen and left the app without completing KYC.',
    script: b => {
      b.screen('kyc/start', kycStart()).wait(2600)
        .tap(20).network('GET', '/v1/kyc/status', 200, 180).wait(380)
        .screen('kyc/pan', kycPan(0)).wait(1900)
        .tap(PAN.input).update(PAN.input, { bc: C.brand }).showKeyboard().wait(600)
        .type(PAN.input, 10, 190).wait(900)
        .hideKeyboard().update(PAN.input, { bc: C.line }).wait(700)
      verifyAttempt(b, true)
      b.wait(3400)
        .tap(PAN.input).update(PAN.input, { bc: C.brand }).showKeyboard().wait(500)
        .type(PAN.input, 0, 70).wait(400)
        .type(PAN.input, 10, 230).wait(800)
        .hideKeyboard().wait(600)
      verifyAttempt(b, false)
      b.wait(1100).rage(PAN.verify, 4, 240)
        .wait(5200)
        .tap(PAN.help).wait(200).screen('help', help()).wait(2100)
        .swipe(196, 600, 196, 420, 420).wait(1200)
        .tap(HELP.faq).add(...helpAnswer()).wait(6400)
        .tap(HELP.back).wait(200).screen('kyc/pan', kycPan(0)).wait(4200)
        .custom('app_backgrounded')
    },
  },

  'pay-rage': {
    id: 'pay-rage',
    reason: 'Tapped “Pay now” 6× while the bank screen loaded',
    screens: ['home', 'upi/pay', 'upi/confirm', 'upi/pin', 'upi/success'],
    signals: ['rage'],
    insightId: 'pay-now-rage',
    relevance: 0.88,
    aiSummary:
      'Returning user sent money via UPI. After tapping “Pay now” the bank connection took 2.9 s with only a small spinner; the user tapped “Pay now” five more times. The UPI PIN was entered on the protected bank screen (not recorded) and the payment succeeded.',
    script: b => {
      b.screen('home', home()).wait(2200)
        .tap(HOME.pay).wait(150).screen('upi/pay', upiPay()).wait(1300)
        .tap(UPI.amount).showKeyboard().wait(500)
        .type(UPI.amount, 4, 260).wait(700)
        .hideKeyboard().wait(400)
        .tap(UPI.proceed).network('POST', '/v1/upi/validate', 200, 310).wait(340)
        .screen('upi/confirm', upiConfirm()).wait(2300)
        .tap(UPI.payNow).network('POST', '/v1/upi/collect', 200, 2900).add(...payOverlay()).wait(500)
        .rage(UPI.payNow, 5, 260)
        .wait(1100)
        .screen('upi/pin', upiPin()).wait(1500)
        .protectedTap().wait(350).protectedTap().wait(350).protectedTap().wait(350).protectedTap().wait(900)
        .network('POST', '/v1/upi/pay', 200, 1400).wait(1500)
        .screen('upi/success', success('Payment successful', 'Money sent instantly via UPI')).wait(3200)
        .tap(UPI.done).wait(150).screen('home', home()).wait(2000)
        .custom('payment_completed')
    },
  },

  'autopay-success': {
    id: 'autopay-success',
    reason: 'Set up Autopay from the new home shortcut',
    screens: ['home', 'autopay', 'autopay/new', 'autopay/success'],
    signals: [],
    insightId: 'autopay-adoption',
    relevance: 0.55,
    aiSummary:
      'Returning user discovered the new Autopay shortcut on the home screen and created a monthly mandate in under a minute, enabling debit reminders. Smooth journey with no friction signals.',
    script: b => {
      b.screen('home', home()).wait(2600)
        .swipe(196, 640, 196, 520, 360).wait(900)
        .tap(HOME.autopay).wait(150).screen('autopay', autopay()).wait(2400)
        .tap(AUTOPAY.setup).wait(150).screen('autopay/new', autopaySetup()).wait(1800)
        .tap(AUTOPAY.amount).update(AUTOPAY.amount, { bc: C.brand }).showKeyboard().wait(500)
        .type(AUTOPAY.amount, 5, 230).wait(600)
        .hideKeyboard().update(AUTOPAY.amount, { bc: C.line }).wait(900)
        .tap(AUTOPAY.remind).update(AUTOPAY.remind, { checked: true }).wait(1400)
        .tap(AUTOPAY.confirm).network('POST', '/v1/autopay/mandates', 201, 640).wait(700)
        .screen('autopay/success', success('Autopay is active', 'We’ll remind you before each debit')).wait(2600)
        .custom('autopay_created')
    },
  },

  'statement-crash': {
    id: 'statement-crash',
    reason: 'Statement download failed twice, then the app crashed',
    screens: ['home', 'statements'],
    signals: ['error', 'crash'],
    insightId: 'statement-500',
    relevance: 0.9,
    aiSummary:
      'User opened Statements and tried to download November’s PDF. The server returned HTTP 500 twice and an error toast appeared each time. On the second retry the app crashed (IllegalStateException in PdfRenderer).',
    script: b => {
      b.screen('home', home()).wait(2000)
        .tap(HOME.statements).wait(150).screen('statements', statements()).wait(2200)
        .tap(STATEMENTS.first).network('GET', '/v1/statements/{id}/pdf', 500, 950).wait(1000)
        .add(...statementToast()).error('Couldn’t download statement', 'statements').wait(2800)
        .remove(STATEMENTS.toast, STATEMENTS.toast + 1).wait(900)
        .tap(STATEMENTS.first).network('GET', '/v1/statements/{id}/pdf', 500, 1010).wait(1050)
        .add(...statementToast()).error('Couldn’t download statement', 'statements').wait(600)
        .crash('java.lang.IllegalStateException: PdfRenderer is closed')
    },
  },
}

export function buildRecording(scenario: Scenario, startTs: number, pace: number, sessionId: string): WireRecord[] {
  const b = new ScriptBuilder(startTs, pace, sessionId)
  scenario.script(b)
  return b.build()
}
