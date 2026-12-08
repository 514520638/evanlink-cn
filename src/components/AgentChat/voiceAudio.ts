/** Resample the browser's native recording into the same small WAV on Safari and Chrome. */
export async function recordingWav(context: AudioContext, recording: Blob) {
  const source = await context.decodeAudioData(await recording.arrayBuffer())
  return encodeRecording(source)
}

export async function encodeRecording(source: AudioBuffer) {
  if (source.duration > 65 || !source.length) throw new Error('录音过长或为空，请重新录制。')
  const offline = new OfflineAudioContext(1, Math.ceil(source.duration * 16000), 16000)
  const input = offline.createBufferSource()
  input.buffer = source
  input.connect(offline.destination)
  input.start()
  const samples = (await offline.startRendering()).getChannelData(0)
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const label = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }
  label(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); label(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  label(36, 'data'); view.setUint32(40, samples.length * 2, true)
  samples.forEach((sample, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true))
  return new Blob([buffer], { type: 'audio/wav' })
}

export async function voiceRequest(conversation: string, action: 'read' | 'transcribe' | 'transcribe?preview=true', body: string | Blob, signal: AbortSignal) {
  const response = await fetch('/agent-api/conversations/' + encodeURIComponent(conversation) + '/voice/' + action, {
    method: 'POST', credentials: 'include', signal, body,
    headers: { 'X-Agent-Request': '1', 'Content-Type': action === 'read' ? 'application/json' : 'audio/wav' },
  })
  if (!response.ok) {
    const detail = await response.json().catch(() => null)
    throw new Error(detail?.detail || '语音服务暂时不可用，请稍后重试。')
  }
  return response
}
