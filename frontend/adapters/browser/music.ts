export type Track = 'menu' | 'gameplay' | 'chase'
type Voice = {
  source: AudioBufferSourceNode
  gain: GainNode
  track: Track
  started: number
  offset: number
}

const levels = { menu: 0.4, gameplay: 0.24, chase: 0.32 }

export class Soundtrack {
  private buffers = new Map<Track, Promise<AudioBuffer>>()
  private offsets = { menu: 0, gameplay: 0, chase: 0 }
  private current?: Voice
  private wanted: Track | null = null
  private bus: GainNode
  private ctx: AudioContext

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    this.bus = ctx.createGain()
    this.bus.connect(ctx.destination)
  }

  private load(track: Track) {
    const cached = this.buffers.get(track)
    if (cached) return cached
    const media = document.querySelector<HTMLAudioElement>('#music-' + track)!
    const pending = fetch(media.src)
      .then((response) => {
        if (!response.ok) throw Error('Piste indisponible : ' + track)
        return response.arrayBuffer()
      })
      .then((data) => this.ctx.decodeAudioData(data))
    this.buffers.set(track, pending)
    return pending
  }

  private fadeOut(seconds: number) {
    const old = this.current
    if (!old) return
    this.current = undefined
    const now = this.ctx.currentTime
    this.offsets[old.track] =
      (old.offset + now - old.started) % old.source.buffer!.duration
    const volume = old.gain.gain
    const start = volume.value
    volume.cancelScheduledValues(now)
    volume.setValueAtTime(start, now)
    volume.linearRampToValueAtTime(0, now + seconds)
    old.source.stop(now + seconds)
  }

  select(track: Track | null) {
    if (track === this.wanted) return
    this.wanted = track
    if (!track) {
      this.fadeOut(0.06)
      // Silence any previous crossfade too.
      this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01)
      return
    }
    this.bus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.02)
    if (this.current?.track === track) return
    // Keep only the menu or the two in-game buffers on a tablet.
    if (track === 'menu') {
      this.buffers.delete('gameplay')
      this.buffers.delete('chase')
    } else this.buffers.delete('menu')
    this.load(track)
      .then((buffer) => {
        if (this.wanted !== track || this.current?.track === track) return
        const now = this.ctx.currentTime
        const fade = track === 'chase' ? 0.32 : 0.75
        this.fadeOut(fade)
        const source = this.ctx.createBufferSource()
        const gain = this.ctx.createGain()
        source.buffer = buffer
        source.loop = true
        source.connect(gain)
        gain.connect(this.bus)
        gain.gain.setValueAtTime(0, now)
        gain.gain.linearRampToValueAtTime(levels[track], now + fade)
        source.onended = () => {
          source.disconnect()
          gain.disconnect()
        }
        const offset = this.offsets[track]
        source.start(now, offset)
        this.current = { track, source, gain, offset, started: now }
        // Prepare the pursuit after exploration has started, not on the menu.
        if (track === 'gameplay')
          void this.load('chase').catch(() => this.buffers.delete('chase'))
      })
      .catch((error) => {
        this.buffers.delete(track)
        if (this.wanted === track) this.fadeOut(0.2)
        console.warn('Musique indisponible', track, error)
      })
  }
}
