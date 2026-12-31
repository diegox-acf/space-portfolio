// The instrument every sound is played on (feature 010, research R1, R3): plain Web Audio, no files.
// The numbers are the listening page's (docs/explorations/space-sound-study.html), as Diego heard them.
// `ctx` is any audio context, so a test can render the sounds without playing them.

/** The noise's own rate; the browser fits it to the output's. */
export const RATE = 44_100
/** An exponential ramp can't start at zero. */
const SILENT = 0.0001
/** A source runs a moment longer than its loudness, so its end can't click. */
const REST = 0.03
/** The first moment a sound can be planned for. */
const SOON = 0.01

export interface Noise {
  white: Float32Array<ArrayBuffer>
  /** Deep, like a rumble. */
  brown: Float32Array<ArrayBuffer>
}

/** Three seconds of noise as plain numbers: made when the file loads, for the first press can't wait. */
export function makeNoise(): Noise {
  const white = new Float32Array(3 * RATE)
  const brown = new Float32Array(3 * RATE)
  let last = 0
  for (let i = 0; i < white.length; i++) {
    const value = Math.random() * 2 - 1
    white[i] = value
    last = (last + 0.02 * value) / 1.02
    brown[i] = last * 3.4
  }
  return { white, brown }
}

interface Part {
  /** Its frequency, and where that slides to. */
  f: number
  to?: number
  /** Seconds until it is loudest. */
  rise?: number
  /** Seconds until it is silent again; without it, it is held until the voice fades. */
  fall?: number
  loud: number
  /** How much of it the echo gets. */
  far?: number
}
export interface Tone extends Part {
  wave?: OscillatorType
}
export interface Hiss extends Part {
  filter?: BiquadFilterType
  q?: number
  deep?: boolean
}

/** One sound: its parts are planned once, and it can be faded while they play. */
export interface Voice {
  tone: (after: number, tone: Tone) => void
  /** Filtered noise: paper, air, dust, rumble. */
  hiss: (after: number, hiss: Hiss) => void
  fade: (seconds: number) => void
  /** When its last part ends, in the output's time. */
  readonly end: number
}

export interface Engine {
  readonly ctx: BaseAudioContext
  /** `level`: how loud the sound is among the others. */
  voice: (level: number) => Voice
  /** Where the background comes in, and the echo. */
  readonly bed: AudioNode
  readonly echo: AudioNode
  /** The background steps back for so long; 0 brings it back now. */
  stepBack: (seconds: number) => void
  /** Everything, faded in or out. */
  heard: (on: boolean, seconds: number) => void
}

export function gain(ctx: BaseAudioContext, value: number, to: AudioNode): GainNode {
  const node = ctx.createGain()
  node.gain.value = value
  node.connect(to)
  return node
}

export function createEngine(ctx: BaseAudioContext, noise: Noise, loudness = 1): Engine {
  const out = gain(ctx, loudness, ctx.destination)
  // One limiter for everything, so sounds that meet never clip.
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.knee.value = 6
  limiter.ratio.value = 12
  limiter.attack.value = 0.002
  limiter.release.value = 0.2
  limiter.connect(out)
  const master = gain(ctx, 0.9, limiter)
  const bed = gain(ctx, 1, master)

  // A soft echo, for what sounds far away.
  const echo = ctx.createDelay()
  echo.delayTime.value = 0.41
  echo.connect(gain(ctx, 0.5, master))
  const dull = ctx.createBiquadFilter()
  dull.type = 'lowpass'
  dull.frequency.value = 1700
  echo.connect(dull)
  dull.connect(gain(ctx, 0.46, echo))

  const buffers = new Map<Float32Array, AudioBuffer>()
  const bufferOf = (samples: Float32Array<ArrayBuffer>) => {
    let buffer = buffers.get(samples)
    if (!buffer) {
      buffer = ctx.createBuffer(1, samples.length, RATE)
      buffer.copyToChannel(samples, 0)
      buffers.set(samples, buffer)
    }
    return buffer
  }

  const voice = (level: number): Voice => {
    const start = ctx.currentTime + SOON
    const near = gain(ctx, level, master)
    const outs = [near]
    const playing = new Set<AudioScheduledSourceNode>()
    let end = start

    const plan = (
      after: number,
      part: Part,
      source: AudioScheduledSourceNode,
      slides: AudioParam,
      first: AudioNode,
    ) => {
      const { f, to, rise = 0.003, fall, loud, far } = part
      const at = start + after
      const shape = gain(ctx, 0, near)
      shape.gain.setValueAtTime(SILENT, at)
      shape.gain.exponentialRampToValueAtTime(loud, at + rise)
      if (fall) shape.gain.exponentialRampToValueAtTime(SILENT, at + rise + fall)
      slides.setValueAtTime(f, at)
      if (to) slides.exponentialRampToValueAtTime(to, at + rise + (fall ?? 0))
      first.connect(shape)
      if (far) {
        const send = gain(ctx, far * level, echo)
        shape.connect(send)
        outs.push(send)
      }
      playing.add(source)
      source.onended = () => {
        playing.delete(source)
        // Nothing left: the browser can forget all of it.
        if (playing.size === 0) for (const node of outs) node.disconnect()
      }
      const stops = fall ? at + rise + fall + REST : Infinity
      end = Math.max(end, stops)
      return { at, stops }
    }

    return {
      get end() {
        return end
      },
      tone(after, tone) {
        const source = ctx.createOscillator()
        source.type = tone.wave ?? 'sine'
        const { at, stops } = plan(after, tone, source, source.frequency, source)
        source.start(at)
        if (stops < Infinity) source.stop(stops)
      },
      hiss(after, hiss) {
        const source = ctx.createBufferSource()
        source.buffer = bufferOf(hiss.deep ? noise.brown : noise.white)
        source.loop = true
        const filter = ctx.createBiquadFilter()
        filter.type = hiss.filter ?? 'bandpass'
        filter.Q.value = hiss.q ?? 1
        source.connect(filter)
        const { at, stops } = plan(
          after,
          { rise: 0.002, ...hiss },
          source,
          filter.frequency,
          filter,
        )
        source.start(at, Math.random() * 2)
        if (stops < Infinity) source.stop(stops)
      },
      fade(seconds) {
        const now = ctx.currentTime
        end = Math.min(end, now + seconds)
        for (const { gain } of outs) gain.setTargetAtTime(0, now, seconds / 5 || SOON / 5)
        for (const source of playing) source.stop(end)
      },
    }
  }

  return {
    ctx,
    voice,
    bed,
    echo,
    stepBack(seconds) {
      const now = ctx.currentTime
      bed.gain.cancelScheduledValues(now)
      if (seconds > 0) bed.gain.setTargetAtTime(0.2, now, 0.25)
      if (seconds < Infinity) bed.gain.setTargetAtTime(1, now + seconds, 0.9)
    },
    heard: (on, seconds) =>
      void out.gain.setTargetAtTime(on ? loudness : 0, ctx.currentTime, seconds / 5),
  }
}
