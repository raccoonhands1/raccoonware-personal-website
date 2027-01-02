// The needle. Holds one decoded clip and reads it at whatever speed the record
// is turning, backwards included. Loaded as text by turntable.ts.
class Turntable extends AudioWorkletProcessor {
  constructor() {
    super()
    this.clip = null      // Float32Array per channel
    this.id = 0
    this.pos = 0          // samples
    this.rate = 0         // 1 = normal speed
    this.on = false
    this.held = false
    this.to = 0           // where the hand has dragged the record, samples
    this.fx = 0           // how much of the scratch sound is mixed in
    this.low = [0, 0]
    this.pop = 0
    this.blocks = 0
    this.port.onmessage = ({ data }) => {
      if ('clip' in data) {
        this.clip = data.clip
        this.id = data.id
        this.pos = this.rate = this.to = 0
      }
      if ('on' in data) this.on = data.on
      if ('held' in data) this.held = data.held
      if ('to' in data) this.to = data.to * sampleRate
    }
  }

  process(_inputs, [out]) {
    const clip = this.clip
    if (!clip) return true
    const end = clip[0].length - 1
    const ease = (seconds) => 1 - Math.exp(-1 / (seconds * sampleRate))
    const slew = ease(this.held ? 0.004 : this.on ? 0.09 : 0.11)   // grab / spin up / brake
    const fade = ease(this.held ? 0.01 : 0.15)

    for (let i = 0; i < out[0].length; i++) {
      const want = this.held
        ? Math.max(-8, Math.min(8, (this.to - this.pos) / (0.02 * sampleRate)))
        : this.on ? 1 : 0
      this.rate += (want - this.rate) * slew
      this.fx += ((this.held ? 1 : 0) - this.fx) * fade
      this.pos += this.rate
      if (this.pos < 0) this.pos = 0
      if (this.pos >= end) {
        this.pos = end
        if (this.on && !this.held) {
          this.on = false
          this.pos = this.rate = 0
          this.port.postMessage({ id: this.id, ended: true })
        }
      }

      const speed = Math.abs(this.rate)
      const loud = Math.min(1, speed / 0.05)          // a still record is silent
      if (Math.random() < 0.0007 * Math.min(3, speed)) this.pop = Math.random() - 0.5
      this.pop *= 0.75
      const k = Math.min(1, 0.06 + speed * 0.5)       // slow drags sound muffled
      const a = Math.floor(this.pos)
      const f = this.pos - a
      for (let c = 0; c < out.length; c++) {
        const src = clip[Math.min(c, clip.length - 1)]
        const dry = src[a] + (src[Math.min(a + 1, end)] - src[a]) * f
        this.low[c] += (dry - this.low[c]) * k
        const wet = Math.tanh(this.low[c] * 2.2) * 0.8 + this.pop
        out[c][i] = (dry + (wet - dry) * this.fx) * loud
      }
    }
    if (++this.blocks % 6 === 0) this.port.postMessage({ id: this.id, at: this.pos / sampleRate })
    return true
  }
}
registerProcessor('turntable', Turntable)
