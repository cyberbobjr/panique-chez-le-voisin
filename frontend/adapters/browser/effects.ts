// Short synthesized cues share the game's AudioContext and mute switch.
type Effect = {
  pulses: number[]
  wave?: OscillatorType
  volume?: number
  sweep?: number
}
const effects: Record<string, Effect> = {
  coin: { pulses: [880, 1320] },
  bonus: { pulses: [530, 790, 1060] },
  alert: { pulses: [340, 250] },
  end: { pulses: [392, 294] },
  win: { pulses: [520, 650, 780, 1040] },
  step: { pulses: [115], volume: 0.035 },
  bark: { pulses: [214, 315, 175], volume: 0.035, wave: 'sawtooth', sweep: 0.48 },
  tick: { pulses: [660] },
  action: { pulses: [440, 550] },
  vacuum: { pulses: [96, 122, 113], wave: 'sawtooth', volume: 0.014, sweep: 1.14 },
  creak: { pulses: [262, 338, 263], wave: 'sawtooth', volume: 0.024, sweep: 1.23 },
  wake: { pulses: [165, 310], sweep: 1.75 },
  gate: { pulses: [487, 487], volume: 0.04 },
  belt: { pulses: [118, 127], volume: 0.025 },
  sensor: { pulses: [870, 740, 870], volume: 0.045 },
  passage: { pulses: [166, 186, 233], sweep: 1.4 },
  armor: { pulses: [620, 1433, 566, 230], wave: 'square', volume: 0.025 },
  bridge: { pulses: [150, 210, 150], volume: 0.04, sweep: 0.72 },
  wet: { pulses: [540], sweep: 0.55 },
  jet: { pulses: [445, 712, 504], wave: 'sine', sweep: 2.4 },
  tunnel: { pulses: [584, 438, 292], wave: 'sine', sweep: 0.68 },
  chocolate: { pulses: [246, 122], sweep: 0.35 },
  flour: { pulses: [512, 231], wave: 'sawtooth', volume: 0.018, sweep: 0.26 },
  car: { pulses: [205, 380], sweep: 0.58, volume: 0.04 },
  train: { pulses: [529, 529, 659], sweep: 0.9, volume: 0.045 },
  spring: { pulses: [190, 340], sweep: 3.4 },
  land: { pulses: [157], sweep: 0.46 },
  warning: { pulses: [676, 676, 872] },
  event: { pulses: [524, 1048], sweep: 1.25 },
  pop: { pulses: [861], sweep: 0.12 },
  endEvent: { pulses: [784, 523], volume: 0.06 },
}

export function playEffect(ctx: AudioContext, name: string) {
  const effect = effects[name]
  if (!effect?.pulses) return
  effect.pulses.forEach((frequency, i) => {
    const at = ctx.currentTime + i * 0.085
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = effect.wave ?? 'triangle'
    osc.frequency.setValueAtTime(frequency, at)
    if (name === 'bark')
      osc.frequency.exponentialRampToValueAtTime(frequency * 1.65, at + 0.022)
    if (effect.sweep)
      osc.frequency.exponentialRampToValueAtTime(frequency * effect.sweep, at + 0.115)
    gain.gain.setValueAtTime(effect.volume ?? 0.085, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.19)
  })
}
