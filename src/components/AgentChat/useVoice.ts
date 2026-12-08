import { useCallback, useEffect, useRef, useState } from 'react'
import { liveCaptions } from './liveCaptions'
import { recordingWav, voiceRequest } from './voiceAudio'

type Phase = 'idle' | 'permission' | 'recording' | 'transcribing' | 'loading' | 'playing'

/** One cancellable recording or playback per chat; leaving a chat releases its microphone. */
export function useVoice(conversation: string, scope: string, append: (text: string) => void, report: (text: string) => void) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [caption, setCaption] = useState('')
  const [captionDelayed, setCaptionDelayed] = useState(false)
  const [reading, setReading] = useState('')
  const active = useRef<AbortController>()
  const recorder = useRef<MediaRecorder>()
  const stop = useCallback(() => {
    active.current?.abort()
    active.current = undefined
    recorder.current = undefined
    setCaption(''); setCaptionDelayed(false)
    setPhase('idle')
    setReading('')
  }, [])
  useEffect(() => {
    const hidden = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', hidden)
    return () => { document.removeEventListener('visibilitychange', hidden); stop() }
  }, [scope, conversation, stop])

  async function run(task: (signal: AbortSignal, context: AudioContext) => Promise<void>, playback = false) {
    stop()
    const controller = new AbortController()
    active.current = controller
    try {
      const context = new AudioContext()
      controller.signal.addEventListener('abort', () => { void context.close().catch(() => {}) }, { once: true })
      if (playback) await context.resume()
      if (!controller.signal.aborted) await task(controller.signal, context)
    } catch (error) {
      if (!controller.signal.aborted) report(error instanceof Error && error.name === 'NotAllowedError'
        ? '麦克风权限未开启，请在浏览器的网站设置中允许录音。' : error instanceof Error ? error.message : '语音处理失败。')
    } finally {
      if (active.current === controller) stop()
    }
  }

  function finishRecording() {
    if (recorder.current?.state === 'recording') recorder.current.stop()
    else stop()
  }

  function record(preview = false) {
    if (active.current && recorder.current?.state === 'recording') { recorder.current.stop(); return }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      report('当前浏览器无法录音，请在 HTTPS 页面使用 Safari 或 Chrome。')
      return
    }
    void run(async (signal, context) => {
      setPhase('permission')
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, channelCount: 1 } })
      const release = () => mic.getTracks().forEach(track => track.stop())
      if (signal.aborted) { release(); return }
      signal.addEventListener('abort', release, { once: true })
      const media = new MediaRecorder(mic)
      recorder.current = media
      const parts: BlobPart[] = []
      media.ondataavailable = event => { if (event.data.size) parts.push(event.data) }
      const recording = new Promise<void>((resolve, reject) => {
        media.onstop = () => resolve()
        media.onerror = () => reject(new Error('录音中断，请再试一次。'))
      })
      const captions = new AbortController()
      const endCaptions = () => captions.abort()
      signal.addEventListener('abort', endCaptions, { once: true })
      media.start()
      if (preview) void liveCaptions(context, mic, conversation, captions.signal, text => {
        setCaption(text); setCaptionDelayed(false)
      }, () => setCaptionDelayed(true)).catch(() => {
        if (!captions.signal.aborted) setCaptionDelayed(true)
      })
      setPhase('recording')
      const timer = window.setTimeout(() => { if (media.state === 'recording') media.stop() }, 60000)
      try { await recording } finally { endCaptions(); clearTimeout(timer); release() }
      if (signal.aborted) return
      setPhase('transcribing')
      const wav = await recordingWav(context, new Blob(parts, { type: media.mimeType }))
      if (signal.aborted) return
      const response = await voiceRequest(conversation, 'transcribe', wav, signal)
      const result = await response.json()
      if (!signal.aborted) append(result.text)
    })
  }

  function read(id: string, text: string) {
    if (reading === id) { stop(); return }
    void run(async (signal, context) => {
      setReading(id)
      // 按自然停顿拆分长文，一次只请求一段，停止后不会继续合成下一段。
      const chunks = text.match(/[\s\S]{1,900}(?:[。！？.!?\n]|$)|[\s\S]{1,900}/gu) || []
      for (const chunk of chunks) {
        if (signal.aborted) break
        setPhase('loading')
        const response = await voiceRequest(conversation, 'read', JSON.stringify({ text: chunk }), signal)
        const buffer = await context.decodeAudioData(await response.arrayBuffer())
        if (signal.aborted) break
        const source = context.createBufferSource()
        source.buffer = buffer
        source.connect(context.destination)
        setPhase('playing')
        await new Promise<void>(resolve => {
          const finish = () => { signal.removeEventListener('abort', finish); resolve() }
          source.onended = finish
          signal.addEventListener('abort', finish, { once: true })
          source.start()
        })
      }
    }, true)
  }
  return { phase, reading, caption, captionDelayed, finishRecording, stop, record, read, inputActive: ['permission', 'recording', 'transcribing'].includes(phase) }
}
