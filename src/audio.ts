import type { Cue, RescueCue } from './combat'

export function createSound(ctx: AudioContext) {
  const master = ctx.createGain(),
    engine = ctx.createGain()
  master.gain.value = 0
  engine.gain.value = 0
  engine.connect(master)
  master.connect(ctx.destination)

  // A pulsing engine note and filtered air share the blade rhythm.
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function air(output: AudioNode, hz: number, loop = false) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    source.buffer = noise
    source.loop = loop
    filter.frequency.value = hz
    source.connect(filter).connect(output)
    return source
  }
  const motor = ctx.createOscillator(),
    blade = ctx.createOscillator()
  const chop = ctx.createGain(),
    depth = ctx.createGain()
  motor.type = 'triangle'
  motor.frequency.value = 62
  blade.frequency.value = 11
  chop.gain.value = 0.56
  depth.gain.value = 0.42
  blade.connect(depth).connect(chop.gain)
  motor.connect(chop).connect(engine)
  air(chop, 850, true).start()
  motor.start()
  blade.start()

  // Pitch drop, noise cutoff, decay time and peak gain.
  const voices = {
    boost: [120, 760, 1400, 0.94, 0.17],
    filled: [420, 940, 500, 0.42, 0.12],
    quenched: [960, 1250, 2200, 0.52, 0.13],
    splash: [180, 90, 1700, 0.5, 0.13],
    rumble: [80, 32, 260, 1.65, 0.23],
    alert: [520, 1040, 380, 0.55, 0.13],
    release: [820, 190, 630, 0.35, 0.09],
    gun: [460, 95, 4200, 0.12, 0.15],
    cannon: [215, 48, 1500, 0.4, 0.21],
    hit: [720, 135, 2800, 0.24, 0.14],
    explosion: [145, 34, 950, 0.95, 0.29],
  } satisfies Record<Exclude<Cue, RescueCue>, number[]>
  const notes = {
    board: [523, 784],
    exit: [659, 440],
    safe: [784, 988, 1175],
  } satisfies Record<RescueCue, number[]>
  function chime(cue: RescueCue) {
    notes[cue].forEach((hz, i) => {
      const start = ctx.currentTime + i * 0.055
      const end = start + (cue === 'safe' ? 0.24 : 0.14)
      const tone = ctx.createOscillator(),
        env = ctx.createGain()
      tone.frequency.value = hz
      env.gain.setValueAtTime(0, start)
      env.gain.linearRampToValueAtTime(0.115, start + 0.008)
      env.gain.exponentialRampToValueAtTime(0.0001, end)
      tone.connect(env).connect(master)
      tone.start(start)
      tone.stop(end)
    })
  }
  function play(cue: Cue, strength = 0) {
    if (cue === 'board' || cue === 'exit' || cue === 'safe') return chime(cue)
    const [high, low, cutoff, duration, peak] = voices[cue]
    const quake = cue === 'rumble' ? strength : 0
    const now = ctx.currentTime,
      end = now + duration + 0.25 * quake
    const env = ctx.createGain(),
      tone = ctx.createOscillator()
    tone.type = 'triangle'
    tone.frequency.setValueAtTime(high, now)
    tone.frequency.exponentialRampToValueAtTime(low, now + duration * 0.35)
    tone.connect(env).connect(master)
    const crack = air(env, cutoff)
    if (cue === 'rumble') crack.playbackRate.value = 0.55 - 0.18 * quake
    env.gain.setValueAtTime(0, now)
    env.gain.linearRampToValueAtTime(peak * (1 + 0.35 * quake), now + 0.004)
    env.gain.exponentialRampToValueAtTime(0.0001, end)
    for (const node of [tone, crack]) {
      node.start(now)
      node.stop(end)
    }
  }
  return {
    play,
    setMode(enabled: boolean, flying: boolean) {
      if (enabled && ctx.state !== 'running') void ctx.resume()
      master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, 0.008)
      engine.gain.setTargetAtTime(flying ? 0.105 : 0, ctx.currentTime, 0.035)
    },
    fly(vx: number, vy: number) {
      const load = Math.abs(vx) / 20 + Math.max(0, vy) / 12
      motor.frequency.setTargetAtTime(62 + 32 * load, ctx.currentTime, 0.15)
      blade.frequency.setTargetAtTime(11 + 4 * load, ctx.currentTime, 0.15)
    },
  }
}
