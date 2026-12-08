import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { useVoice } from './useVoice'
import styles from './Voice.module.css'

type Props = { voice: ReturnType<typeof useVoice>; disabled: boolean; english: boolean; children: ReactNode }

export function HoldToTalk({ voice, disabled, english, children }: Props) {
  const gesture = useRef<{ pointer: number; y: number; timer: number; started: boolean }>()
  const suppressClick = useRef(false)
  const [cancel, setCancel] = useState(false)
  const t = (zh: string, en: string) => english ? en : zh
  function release(discard: boolean) {
    const press = gesture.current
    if (!press) return
    gesture.current = undefined
    window.clearTimeout(press.timer)
    setCancel(false)
    if (press.started) {
      if (discard) voice.stop()
      else voice.finishRecording()
    }
  }
  useEffect(() => () => window.clearTimeout(gesture.current?.timer), [])
  return <div className={styles.gestureField} data-recording={voice.inputActive}
      onContextMenu={event => { if (gesture.current) event.preventDefault() }}
      onPointerDown={event => {
        if (disabled || voice.inputActive || event.pointerType === 'mouse' || event.button !== 0 || !event.isPrimary || gesture.current) return
        const field = event.currentTarget.querySelector('textarea')
        if (!field || event.target !== field) return
        event.preventDefault()
        suppressClick.current = false
        field.setPointerCapture(event.pointerId)
        const press = { pointer: event.pointerId, y: event.clientY, timer: 0, started: false }
        gesture.current = press
        press.timer = window.setTimeout(() => {
          press.started = true
          suppressClick.current = true
          field.blur()
          voice.record(true)
        }, 360)
      }}
      onPointerMove={event => {
        const press = gesture.current
        if (press?.pointer === event.pointerId) setCancel(press.y - event.clientY >= 48)
      }}
      onPointerUp={event => {
        const press = gesture.current
        if (press?.pointer !== event.pointerId) return
        event.preventDefault()
        const discard = press.y - event.clientY >= 48
        if (!press.started && !discard) event.currentTarget.querySelector('textarea')?.focus()
        release(discard)
      }}
      onClickCapture={event => {
        if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false }
      }}
      onPointerCancel={() => release(true)} onLostPointerCapture={() => release(true)}>
    {children}
    {voice.inputActive && <div className={styles.captionCard} onPointerDown={event=>event.stopPropagation()} data-cancel={cancel}>
      <span className={styles.captionLabel}><i/>{cancel ? t('松开将丢弃录音','Release to discard') :
        voice.phase === 'permission' ? t('正在打开麦克风…','Opening microphone…') :
        voice.phase === 'transcribing' ? t('正在核对整段录音','Checking full recording') : t('语音转文字','Live transcription')}</span>
      <div className={styles.captionText} role="status" ref={node => { if (node) node.scrollTop = node.scrollHeight }}>
        {voice.caption || (voice.captionDelayed ? t('预览暂不可用，松开后转写','Preview unavailable. Release to transcribe.') : t('说点什么…','Start speaking…'))}
      </div>
    </div>}
  </div>
}
