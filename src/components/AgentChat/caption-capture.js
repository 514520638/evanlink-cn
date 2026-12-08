// Deliver short mono PCM blocks without doing network or encoding work on the audio thread.
class CaptionCapture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.block = new Float32Array(Math.round(sampleRate / 4))
    this.offset = 0
  }
  process(inputs) {
    const channel = inputs[0]?.[0]
    if (!channel) return true
    for (const sample of channel) {
      this.block[this.offset++] = sample
      if (this.offset === this.block.length) {
        this.port.postMessage(this.block, [this.block.buffer])
        this.block = new Float32Array(Math.round(sampleRate / 4))
        this.offset = 0
      }
    }
    return true
  }
}
registerProcessor('evan-caption-capture', CaptionCapture)
