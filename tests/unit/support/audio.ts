// A stand-in for the audio output that writes down what is planned on it, so the sounds can be tested
// without a browser (feature 010, research R6). `tests/e2e/sound-levels.spec.ts` renders the real thing.

type Step =
  | { kind: 'set' | 'linear' | 'exponential'; value: number; at: number }
  | { kind: 'target'; value: number; at: number; tau: number }

export class FakeParam {
  steps: Step[] = []
  private start: number
  constructor(start: number) {
    this.start = start
  }
  get value() {
    return this.start
  }
  set value(value: number) {
    this.start = value
  }
  setValueAtTime(value: number, at: number) {
    this.steps.push({ kind: 'set', value, at })
    return this
  }
  linearRampToValueAtTime(value: number, at: number) {
    this.steps.push({ kind: 'linear', value, at })
    return this
  }
  exponentialRampToValueAtTime(value: number, at: number) {
    if (!(value > 0)) throw new RangeError('an exponential ramp needs a value over 0')
    this.steps.push({ kind: 'exponential', value, at })
    return this
  }
  setTargetAtTime(value: number, at: number, tau: number) {
    this.steps.push({ kind: 'target', value, at, tau })
    return this
  }
  cancelScheduledValues(from: number) {
    this.steps = this.steps.filter(({ at }) => at < from)
    return this
  }

  /** The value at a time, as the specification counts it. */
  valueAt(time: number): number {
    const steps = [...this.steps].sort((a, b) => a.at - b.at)
    let value = this.start
    let since = 0
    for (const [i, step] of steps.entries()) {
      if (step.kind === 'linear' || step.kind === 'exponential') {
        if (time < step.at) {
          const done = (time - since) / (step.at - since)
          return step.kind === 'linear'
            ? value + (step.value - value) * done
            : value * (step.value / value) ** done
        }
        value = step.value
      } else {
        if (time < step.at) return value
        if (step.kind !== 'target') value = step.value
        else {
          const end = Math.min(time, steps[i + 1]?.at ?? Infinity)
          value = step.value + (value - step.value) * Math.exp(-(end - step.at) / step.tau)
        }
      }
      since = step.at
    }
    return value
  }
}

export class FakeNode {
  readonly kind: string
  readonly to = new Set<FakeNode>()
  readonly from = new Set<FakeNode>()
  readonly params: Record<string, FakeParam> = {}
  type = ''
  buffer: unknown = null
  loop = false
  startedAt: number | null = null
  stopsAt = Infinity
  ended = false
  onended: (() => void) | null = null
  constructor(kind: string, params: Record<string, number>) {
    this.kind = kind
    for (const [name, value] of Object.entries(params)) {
      const param = new FakeParam(value)
      this.params[name] = param
      Object.defineProperty(this, name, { value: param })
    }
  }
  connect(to: FakeNode) {
    this.to.add(to)
    to.from.add(this)
    return to
  }
  disconnect() {
    for (const node of this.to) node.from.delete(this)
    this.to.clear()
  }
  start(at = 0) {
    if (this.startedAt !== null) throw new Error('started twice')
    this.startedAt = at
  }
  stop(at = 0) {
    if (this.startedAt === null) throw new Error('stopped before it started')
    this.stopsAt = at
  }
}

const PARAMS: Record<string, Record<string, number>> = {
  Gain: { gain: 1 },
  Delay: { delayTime: 0 },
  BiquadFilter: { frequency: 350, Q: 1 },
  Oscillator: { frequency: 440, detune: 0 },
  BufferSource: { playbackRate: 1 },
  DynamicsCompressor: { threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 },
}

export class FakeOutput extends EventTarget {
  currentTime = 0
  sampleRate = 48_000
  state: AudioContextState | 'interrupted' = 'running'
  readonly nodes: FakeNode[] = []
  readonly destination = new FakeNode('Destination', {})

  private make(kind: string) {
    const node = new FakeNode(kind, PARAMS[kind]!)
    this.nodes.push(node)
    return node
  }
  createGain = () => this.make('Gain')
  createDelay = () => this.make('Delay')
  createBiquadFilter = () => this.make('BiquadFilter')
  createOscillator = () => this.make('Oscillator')
  createBufferSource = () => this.make('BufferSource')
  createDynamicsCompressor = () => this.make('DynamicsCompressor')
  createBuffer = (_: number, length: number, sampleRate: number) => ({
    length,
    sampleRate,
    copyToChannel: () => {},
  })
  resume = () => {
    this.state = 'running'
    return Promise.resolve()
  }
  suspend = () => {
    this.state = 'suspended'
    return Promise.resolve()
  }

  close = () => {
    this.state = 'closed'
    return Promise.resolve()
  }

  /** What makes the sounds: tones and noise. */
  get sources() {
    return this.nodes.filter(({ kind }) => kind === 'Oscillator' || kind === 'BufferSource')
  }
  /** The ones that sound at some time from now on. */
  get left() {
    return this.sources.filter(
      ({ stopsAt, startedAt }) =>
        stopsAt > this.currentTime && startedAt !== null && stopsAt > startedAt,
    )
  }
  /** The clock runs on to `time`; what has ended by then says so. */
  runTo(time: number) {
    this.currentTime = time
    for (const node of this.sources) {
      if (node.ended || node.stopsAt > time) continue
      node.ended = true
      node.onended?.()
    }
  }
  asContext() {
    return this as unknown as AudioContext
  }
}

/** The way from a node to the speakers, as the sum of its gains at a time. */
export function levelAt(node: FakeNode, time: number): number {
  const own = node.kind === 'Gain' ? node.params.gain!.valueAt(time) : 1
  if (node.kind === 'Destination') return 1
  // The echo and the limiter don't count: it is the loudest direct way.
  const ways = [...node.to].filter(({ kind }) => kind !== 'Delay')
  return own * Math.max(0, ...ways.map((next) => levelAt(next, time)))
}
