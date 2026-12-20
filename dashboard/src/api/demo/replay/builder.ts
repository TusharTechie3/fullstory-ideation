import type { WireNode, WireRecord } from '@perceptra/player'

export const W = 393
export const H = 852
export const KEYBOARD_ID = 999

/** Writes a scripted user session as Perceptra wire records, the same format the SDK produces. */
export class ScriptBuilder {
  private readonly records: WireRecord[] = []
  private nodes = new Map<number, WireNode>()
  private t: number

  constructor(start: number, private readonly pace = 1, sessionId = 'demo') {
    this.t = start
    this.records.push({ t: 'meta', ts: start, sessionId })
  }

  wait(ms: number) {
    this.t += Math.round(ms * this.pace)
    return this
  }

  screen(name: string, nodes: WireNode[]) {
    this.records.push({ t: 'screen', ts: this.t, name })
    this.t += 30
    this.records.push({ t: 'full', ts: this.t, w: W, h: H, nodes })
    this.nodes = new Map(nodes.map(n => [n.id, n]))
    return this
  }

  add(...nodes: WireNode[]) {
    nodes.forEach(n => this.nodes.set(n.id, n))
    return this.diff({ add: nodes })
  }

  update(id: number, patch: Partial<WireNode>) {
    const old = this.nodes.get(id)
    if (old) this.nodes.set(id, { ...old, ...patch })
    return this.diff({ update: [{ id, ...patch }] })
  }

  remove(...ids: number[]) {
    ids.forEach(id => this.nodes.delete(id))
    return this.diff({ remove: ids })
  }

  tap(id: number) {
    const n = this.nodes.get(id)
    if (!n) throw new Error(`tap target ${id} not on screen`)
    this.records.push({ t: 'tap', ts: this.t, x: Math.round(n.x + n.w / 2), y: Math.round(n.y + n.h / 2), target: id, targetType: n.type })
    this.t += 120
    return this
  }

  rage(id: number, count: number, gapMs = 230) {
    for (let i = 0; i < count; i++) this.tap(id).wait(gapMs - 120)
    return this
  }

  /** Tap inside a protected (blocked) area: position is never recorded. */
  protectedTap() {
    this.records.push({ t: 'tap', ts: this.t, blocked: true })
    this.t += 120
    return this
  }

  swipe(x1: number, y1: number, x2: number, y2: number, dur = 380) {
    this.t += dur
    this.records.push({ t: 'swipe', ts: this.t, dur, x1, y1, x2, y2 })
    return this
  }

  type(id: number, toLen: number, perCharMs = 180) {
    let len = this.nodes.get(id)?.len ?? 0
    while (len !== toLen) {
      len += len < toLen ? 1 : -1
      this.wait(perCharMs).update(id, { len })
    }
    return this
  }

  showKeyboard() {
    return this.add({ id: KEYBOARD_ID, p: 0, type: 'keyboard', x: 0, y: H - 300, w: W, h: 300 })
  }

  hideKeyboard() {
    return this.remove(KEYBOARD_ID)
  }

  /** Records a request that completes `dur` ms from now; the script clock does not move. */
  network(method: string, path: string, status: number, dur: number) {
    this.records.push({ t: 'network', ts: this.t + dur, method, path, status, dur })
    return this
  }

  error(message: string, screen?: string) {
    this.records.push({ t: 'error', ts: this.t, message, screen })
    return this
  }

  crash(message: string) {
    this.records.push({ t: 'crash', ts: this.t, message })
    return this
  }

  custom(name: string) {
    this.records.push({ t: 'custom', ts: this.t, name })
    return this
  }

  build(): WireRecord[] {
    return this.records
  }

  private diff(d: { add?: WireNode[]; remove?: number[]; update?: (Partial<WireNode> & { id: number })[] }) {
    this.records.push({ t: 'diff', ts: this.t, add: d.add ?? [], remove: d.remove ?? [], update: d.update ?? [] })
    this.t += 16
    return this
  }
}
