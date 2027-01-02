import workletSource from './turntable.worklet.js?raw'

// Plays a clip like a record: it can be stopped, dragged and run backwards,
// which an <audio> element can't do. The sound itself is made in the worklet.

export class Turntable {
  /** seconds into the clip */
  at = 0
  duration = 0
  onended = () => {}

  private ctx?: AudioContext
  private node?: Promise<AudioWorkletNode>
  private bytes = new Map<string, Promise<ArrayBuffer>>()
  private url = ''
  private loading?: Promise<void>
  private id = 0
  private on = false
  private held = false
  private nap = 0

  /** Start downloading early (e.g. on hover), so the click is instant. */
  prefetch(url: string) {
    let hit = this.bytes.get(url)
    if (!hit) {
      hit = fetch(url).then((r) => {
        if (!r.ok) throw new Error(`preview ${r.status}`)
        return r.arrayBuffer()
      })
      hit.catch(() => this.bytes.delete(url))   // may be retried
      this.bytes.set(url, hit)
    }
    return hit
  }

  /** Put a clip on. Call it straight from a click: browsers insist. */
  load(url: string): Promise<void> {
    window.clearTimeout(this.nap)
    this.ctx ??= new AudioContext()
    this.ctx.resume()
    if (this.url === url && this.loading) return this.loading
    this.clear()
    this.url = url
    const id = this.id
    const loading = (async () => {
      const [node, bytes] = await Promise.all([this.start(), this.prefetch(url)])
      const audio = await this.ctx!.decodeAudioData(bytes.slice(0))
      if (id !== this.id) return                 // another track went on meanwhile
      this.duration = audio.duration
      const clip = Array.from({ length: audio.numberOfChannels }, (_, c) => audio.getChannelData(c).slice())
      node.port.postMessage({ clip, id, on: this.on, held: this.held }, clip.map((c) => c.buffer))
    })()
    loading.catch(() => { if (id === this.id) this.loading = undefined })
    return (this.loading = loading)
  }

  /** Take the clip off. */
  clear() {
    this.id++
    this.url = ''
    this.loading = undefined
    this.at = this.duration = 0
    this.send({ clip: null, id: this.id })
  }

  run(on: boolean) {
    this.on = on
    this.send({ on })
    this.rest()
  }

  /** A hand on the record, at this many seconds into the clip. */
  hold(to: number) {
    this.held = true
    window.clearTimeout(this.nap)
    this.send({ held: true, to })
  }

  release() {
    this.held = false
    this.send({ held: false })
    this.rest()
  }

  close() {
    window.clearTimeout(this.nap)
    this.id++
    this.ctx?.close()
  }

  private start() {
    if (!this.node) {
      this.node = (async () => {
        const ctx = this.ctx!
        const src = URL.createObjectURL(new Blob([workletSource], { type: 'text/javascript' }))
        await ctx.audioWorklet.addModule(src).finally(() => URL.revokeObjectURL(src))
        const node = new AudioWorkletNode(ctx, 'turntable', { numberOfInputs: 0, outputChannelCount: [2] })
        node.port.onmessage = ({ data }) => {
          if (data.id !== this.id) return
          if (data.ended) {
            this.on = false
            this.at = 0
            this.onended()
            this.rest()
          } else this.at = data.at
        }
        const volume = new GainNode(ctx, { gain: 0.6 })
        node.connect(volume).connect(ctx.destination)
        return node
      })()
      this.node.catch(() => (this.node = undefined))
    }
    return this.node
  }

  private send(msg: object) {
    this.node?.then((n) => n.port.postMessage(msg), () => {})
  }

  /** Let the audio thread sleep once the record has wound down. */
  private rest() {
    window.clearTimeout(this.nap)
    if (this.on || this.held) return
    this.nap = window.setTimeout(() => this.ctx?.suspend(), 1500)
  }
}
