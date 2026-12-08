import processorUrl from './caption-capture.js?worker&url'
import { encodeRecording, voiceRequest } from './voiceAudio'

/** MiniMax accepts files. Submit consecutive short windows, with only one preview in flight. */
export async function liveCaptions(context: AudioContext, mic: MediaStream, conversation: string,
  signal: AbortSignal, update: (text: string) => void, unavailable: () => void) {
  await context.resume()
  if (signal.aborted) return
  await context.audioWorklet.addModule(processorUrl)
  if (signal.aborted) return
  const source = context.createMediaStreamSource(mic)
  const node = new AudioWorkletNode(context, 'evan-caption-capture')
  source.connect(node)
  node.connect(context.destination) // Processor outputs silence; the microphone is never monitored.
  let blocks: Float32Array[] = []
  let pending = false
  let transcript = ''
  const cleanup = () => { source.disconnect(); node.disconnect(); node.port.close(); blocks = [] }
  signal.addEventListener('abort', cleanup, { once: true })
  node.port.onmessage = async ({ data }: MessageEvent<Float32Array>) => {
    if (signal.aborted) return
    blocks.push(data)
    if (pending || blocks.length < 10) return
    pending = true
    const segment = blocks
    blocks = []
    try {
      const audio = context.createBuffer(1, segment.reduce((n, block) => n + block.length, 0), context.sampleRate)
      let offset = 0
      for (const block of segment) { audio.getChannelData(0).set(block, offset); offset += block.length }
      const wav = await encodeRecording(audio)
      if (signal.aborted) return
      const response = await voiceRequest(conversation, 'transcribe?preview=true', wav, signal)
      const { text } = await response.json()
      if (!signal.aborted && text) { transcript += (transcript ? ' ' : '') + text; update(transcript) }
    } catch {
      if (!signal.aborted) unavailable()
    } finally { pending = false }
  }
}
