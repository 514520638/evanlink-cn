import { useEffect, useRef, useState } from 'react'
import { Modal } from 'antd'
import { PhoneFilled, AudioOutlined, PauseOutlined } from '@ant-design/icons'
import { agentApi } from '../../api/agent'
import { hearTurn, speakTurn } from './callAudio'
import { voiceRequest } from './voiceAudio'
import styles from './Voice.module.css'

type Stage = 'ready' | 'connecting' | 'listening' | 'recognizing' | 'thinking' | 'speaking'
export function VoiceCall({chat, name, close, refresh, english}: {
  chat:string; name:string; close:()=>void; refresh:()=>void; english:boolean
}) {
  const [stage,setStage]=useState<Stage>('ready')
  const [caption,setCaption]=useState('')
  const life=useRef<AbortController>()
  const playback=useRef<AbortController>()
  const t=(zh:string,en:string)=>english?en:zh
  const hangUp=()=>{life.current?.abort();close()}
  useEffect(()=>{
    const hide=()=>{if(document.hidden) hangUp()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{life.current?.abort();document.removeEventListener('visibilitychange',hide)}
  },[])
  async function start() {
    if(life.current) return
    const session=new AbortController()
    life.current=session
    const signal=session.signal
    let mic:MediaStream|undefined
    let context:AudioContext|undefined
    const release=()=>{playback.current?.abort();mic?.getTracks().forEach(track=>track.stop());if(context && context.state!=='closed')void context.close().catch(()=>{})}
    signal.addEventListener('abort',release,{once:true})
    try {
      setStage('connecting');setCaption('')
      context=new AudioContext()
      const resumed=context.resume().catch(() => {})
      mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
      signal.throwIfAborted()
      await resumed
      while(!signal.aborted) {
        mic.getAudioTracks().forEach(track=>track.enabled=true)
        setStage('listening')
        const wav=await hearTurn(context,mic,signal)
        mic.getAudioTracks().forEach(track=>track.enabled=false)
        setStage('recognizing')
        const {text}=await (await voiceRequest(chat,'transcribe',wav,signal)).json()
        signal.throwIfAborted()
        setCaption(text);setStage('thinking')
        let answer='',review=false
        await agentApi.send(chat,text,event=>{
          if(event.type==='done') answer=event.answer
          if(event.type==='approval_required') review=true
          if(event.type==='error') throw new Error(event.message)
        },signal)
        signal.throwIfAborted()
        refresh()
        if(review){close();return}
        if(!answer) throw new Error('未收到可朗读的回复。')
        setCaption(answer);setStage('speaking')
        const speaker=new AbortController()
        playback.current=speaker
        try {await speakTurn(context,chat,answer,speaker.signal)}
        catch(error){if(!speaker.signal.aborted)throw error}
        finally{playback.current=undefined}
      }
    } catch(error) {
      if(!signal.aborted){setCaption(error instanceof Error?error.message:'语音连接失败');setStage('ready');refresh()}
    } finally {
      release();signal.removeEventListener('abort',release);life.current=undefined
    }
  }
  const labels={ready:t('开始通话','Start call'),connecting:t('连接麦克风…','Connecting…'),listening:t('我在听','Listening'),recognizing:t('正在转写','Transcribing'),thinking:t('正在思考','Thinking'),speaking:t('正在说话','Speaking')}
  return <Modal rootClassName={styles.callModal} open centered footer={null} title={name+' · '+t('语音通话','Voice call')} onCancel={hangUp} width={400}>
    <section className={styles.call} data-stage={stage}>
      <div className={styles.orb} aria-hidden="true"><span/><span/><span/><span/><span/></div>
      <strong role="status">{labels[stage]}</strong>
      <p>{caption || t('自然说话，停顿片刻后我会回答。','Speak naturally. Pause briefly for a reply.')}</p>
      <div>{stage==='ready' && <button onClick={()=>void start()}><AudioOutlined/> {labels.ready}</button>}
        {stage==='speaking' && <button onClick={()=>playback.current?.abort()}><PauseOutlined/> {t('打断，继续说','Interrupt')}</button>}
        <button className={styles.hangUp} onClick={hangUp}><PhoneFilled/> {t('挂断','End call')}</button></div>
    </section>
  </Modal>
}
