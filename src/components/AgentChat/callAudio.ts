import { recordingWav, voiceRequest } from './voiceAudio'

/** End a turn after speech followed by silence. Quiet rooms never generate empty requests. */
export async function hearTurn(context: AudioContext, mic: MediaStream, signal: AbortSignal) {
  signal.throwIfAborted()
  const recorder = new MediaRecorder(mic)
  const source = context.createMediaStreamSource(mic)
  const meter = context.createAnalyser()
  meter.fftSize = 1024
  source.connect(meter)
  const samples = new Float32Array(meter.fftSize)
  const parts: Blob[] = []
  let voiced = 0
  let lastSpeech = 0
  const start = performance.now()
  const finish = () => { if (recorder.state === 'recording') recorder.stop() }
  let timer = 0
  try {
    await new Promise<void>((resolve, reject) => {
      recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data) }
      recorder.onstop = () => resolve()
      recorder.onerror = () => reject(new Error('麦克风中断，请重新连接。'))
      recorder.start()
      signal.addEventListener('abort', finish, {once:true})
      timer = window.setInterval(() => {
        meter.getFloatTimeDomainData(samples)
        let energy = 0
        for (const value of samples) energy += value * value
        const now = performance.now()
        if (Math.sqrt(energy / samples.length) > .012) { voiced++; lastSpeech = now }
        if ((voiced >= 3 && now-lastSpeech > 1050) || now-start >= 58000) finish()
      }, 80)
    })
    signal.throwIfAborted()
    if (voiced < 3) throw new Error('长时间未检测到人声，通话已结束。')
    return await recordingWav(context, new Blob(parts, {type:recorder.mimeType}))
  } finally {
    clearInterval(timer); signal.removeEventListener('abort',finish)
    finish(); source.disconnect(); meter.disconnect()
  }
}

export async function speakTurn(context: AudioContext, chat: string, text: string, signal: AbortSignal) {
  for (const chunk of text.match(/[\s\S]{1,900}(?:[。！？.!?\n]|$)|[\s\S]{1,900}/gu) || []) {
    signal.throwIfAborted()
    const response = await voiceRequest(chat,'read',JSON.stringify({text:chunk}),signal)
    const audio = await context.decodeAudioData(await response.arrayBuffer())
    signal.throwIfAborted()
    const source = context.createBufferSource()
    source.buffer = audio
    source.connect(context.destination)
    await new Promise<void>(resolve => {
      const stop = () => source.stop()
      source.onended = () => { signal.removeEventListener('abort',stop); source.disconnect(); resolve() }
      signal.addEventListener('abort',stop,{once:true})
      source.start()
    })
  }
}
