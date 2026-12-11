import { PhoneOutlined, AudioOutlined, SoundOutlined, LoadingOutlined, CloseOutlined } from '@ant-design/icons'
import { VoiceCall } from './VoiceCall'
import { HoldToTalk } from './HoldToTalk'
import { useVoice } from './useVoice'
import voiceStyles from './Voice.module.css'
import { useChatEntry } from '../../hooks/useChatEntry'
import { AUTH_EVENT, loginAdmin } from '../../utils/adminAuth'
import { GuestQuestions } from '../GuestQuestions'
import { useFloatingLauncher } from '../../hooks/useFloatingLauncher'
import { createPortal } from 'react-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, Checkbox, Collapse, Drawer, Input, Dropdown, Modal, Select, Spin, Tag } from 'antd'
import { ArrowDownOutlined, FullscreenOutlined, MoreOutlined, FileTextOutlined, PictureOutlined, EditOutlined, DeleteOutlined, GlobalOutlined, ArrowLeftOutlined, CommentOutlined, LoginOutlined, LogoutOutlined, PlusOutlined, ReloadOutlined, SendOutlined, StopOutlined } from '@ant-design/icons'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { agentApi, AgentApiError, type AgentEvent, type AgentRole, type Conversation, type PendingApproval } from '../../api/agent'
import { useLanguage } from '../../hooks/useLanguage'
import styles from './AgentChat.module.css'
import { combined, draftsFromPending, toDecisions, type Draft } from './approval'
import { revealStream } from './revealStream'
import { prepareImage, ChatImage, UserContent } from './images'
import { wantsArchive } from './archiveIntent'
import { formats } from './PolicyPanel'
import LibraryDrawer from './LibraryDrawer'

type Message = { id: string; role: 'user' | 'assistant'; content: string; deltaEnds?: number[] }
const STORAGE = 'evan-agent-conversation'
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`
const savedId = () => { try { return sessionStorage.getItem(STORAGE) || localStorage.getItem(STORAGE) } catch { return null } }
const rememberId = (value: string) => { try { sessionStorage.setItem(STORAGE, value); localStorage.setItem(STORAGE,value) } catch { /* 无存储权限仍可聊天 */ } }

/** 用折起的蓝色信笺标记数字分身；小尺寸用于回复签名。 */
function SignalMark() {
  return <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
    <path d="M7 32 72 13 53 68 33 50 23 60 21 42Z" fill="#187AE2" />
    <path d="M7 32 72 13 21 42Z" fill="#80C7FF" />
    <path d="m21 42 51-29-39 37-10 10Z" fill="#09549F" />
    <path d="m33 50 39-37-19 55Z" fill="#3196F3" />
  </svg>
}

/** 全站聊天抽屉：状态属于组件，凭据仅由服务端 HttpOnly Cookie 管理。 */
export default function AgentChat({ standalone = false, initialOpen = false }: { standalone?: boolean; initialOpen?: boolean }) {
  const { language } = useLanguage()
  const tr = (zh: string, en: string) => language === 'zh' ? zh : en
  const [open, setOpen] = useState(standalone || initialOpen)
  const documentInput=useRef<HTMLInputElement>(null)
  const [documentFile,setDocumentFile]=useState<File>()
  const [pendingFile,setPendingFile]=useState<{file:File;message:string}>()
  const [library,setLibrary]=useState<'knowledge'|'archives'|null>(null)
  const knowledgeExpired = useCallback(() => {
    setLibrary(null); setRole('guest'); setReady(false)
    setMessages([]); setPending(null); setDrafts([])
    setError('本人登录已失效，请重新登录后管理资料。')
  }, [])
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [renaming, setRenaming] = useState('')
  const [dialogs, dialogHolder] = Modal.useModal()
  const [archive,setArchive] = useState<{id:string;title:string}>()
  const selectArchive = (doc:{id:string;title:string}) => { setArchive(doc);setDocumentFile(undefined);setLibrary(null) }
  const [nameDraft, setNameDraft] = useState('')
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'searching' | 'writing' | 'analyzing' | 'generating'>('idle')
  const [writingId, setWritingId] = useState('')
  const busyRef = useRef(false)
  const [role, setRole] = useState<AgentRole>('guest')
  const [conversationId, setConversationId] = useState('')
  const [conversations, setConversations] = useState<{ conversation_id: string; message_count: number; title?: string | null }[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [attachment, setAttachment] = useState<{ blob: Blob; url: string } | null>(null)
  const [preparingImage, setPreparingImage] = useState(false)
  const imageEpoch = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)
  useEffect(() => () => { if (attachment) URL.revokeObjectURL(attachment.url) }, [attachment])
  useEffect(() => { imageEpoch.current++; setAttachment(null); setArchive(undefined);setDocumentFile(undefined);setPendingFile(undefined);setLibrary(null) }, [conversationId, role])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loginOpen, setLoginOpen] = useState(false)
  const [blogUsername, setBlogUsername] = useState('')
  const [questionsOpen, setQuestionsOpen] = useState(false)
  const [authVersion, setAuthVersion] = useState(0)
  const authReload = useRef(false)
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState<PendingApproval | null>(null)
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [draftDirty, setDraftDirty] = useState(false)
  const [restoredPhase,setRestoredPhase] = useState<NonNullable<Conversation['operation']>['phase']>()
  const [serverRunning, setServerRunning] = useState(false)
  const [mobileVoice, setMobileVoice] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  const [callOpen,setCallOpen] = useState(false)
  const [interrupted,setInterrupted] = useState<Conversation['operation']>(null)
  useEffect(()=>{setCallOpen(false)},[conversationId, authVersion, open])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const change = () => setMobileVoice(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  const voice = useVoice(conversationId, [role, open, ready, busy, serverRunning, authVersion, mobileVoice].join(':'),
    transcript => { setText(previous => previous ? previous + '\n' + transcript : transcript) }, setError)
  const pressTime = useRef(0)
  const ignoreVoiceClick = useRef(false)
  const abort = useRef<AbortController | null>(null)
  const alive = useRef(true)
  const [awayFromLatest,setAwayFromLatest] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  const follow = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; abort.current?.abort() }
  }, [])
  useEffect(() => {
    if (open && follow.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [messages, pending, open, phase])

  useEffect(() => {
    if (!draftDirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [draftDirty])
  const revision = useRef('')
  const versionOf = (state: Pick<Conversation, 'operation' | 'running' | 'partial_length'>) =>
    [state.operation?.id, state.operation?.status, state.operation?.phase, state.running, state.partial_length].join(':')
  useEffect(() => {
    if (!open || !ready || !conversationId) return
    const controller = new AbortController()
    let timer = 0
    let checking = false
    async function sync() {
      if (checking || controller.signal.aborted || document.hidden || busyRef.current) return
      checking = true
      try {
        const state = await agentApi.conversationStatus(conversationId, controller.signal)
        if (versionOf(state) !== revision.current && !busyRef.current && !controller.signal.aborted) {
          const fresh = await agentApi.conversation(conversationId)
          if (!busyRef.current && !controller.signal.aborted) applyConversation(conversationId, fresh)
        }
      } catch (reason) {
        if (!controller.signal.aborted && reason instanceof AgentApiError && [401,403].includes(reason.status)) fail(reason)
        // A temporary network outage is retried by the next tick or online event.
      } finally { checking = false }
    }
    const wake = () => { void sync() }
    const resumed = () => {
      if (document.hidden) return
      // A suspended H5 stream can remain open without receiving further events.
      // Detach only after the server confirms it accepted this operation.
      const active = abort.current
      if (active && busyRef.current) {
        void agentApi.conversationStatus(conversationId, controller.signal).then(state => {
          if (!controller.signal.aborted && abort.current === active && (state.running || versionOf(state) !== revision.current)) active.abort()
        }).catch(() => {})
      } else wake()
    }
    wake()
    timer = window.setInterval(wake, serverRunning ? 1500 : 10000)
    document.addEventListener('visibilitychange', resumed)
    window.addEventListener('pageshow', resumed)
    window.addEventListener('online', resumed)
    return () => {
      controller.abort(); window.clearInterval(timer)
      document.removeEventListener('visibilitychange', resumed)
      window.removeEventListener('pageshow', resumed)
      window.removeEventListener('online', resumed)
    }
  }, [open, ready, busy, serverRunning, conversationId, authVersion])

  function setReview(value: PendingApproval | null) {
    setPending(value)
    setConfirmed(false)
    setDrafts(draftsFromPending(value))
    setDraftDirty(false)
  }
  function fail(reason: unknown) {
    if (!alive.current) return
    if (reason instanceof AgentApiError && (reason.status === 401 || reason.status === 403)) {
      setServerRunning(false); setReady(false); setInterrupted(null); setMessages([]); setReview(null); setConversations([]); setConversationId(''); setRole('guest')
    }
    setError(reason instanceof Error ? reason.message : tr('请求失败，请重试。', 'Request failed. Please retry.'))
  }
  async function loadConversation(value: string) {
    const result = await agentApi.conversation(value)
    if (alive.current) applyConversation(value, result)
  }
  function applyConversation(value: string, result: Conversation) {
    revision.current = versionOf(result)
    setConversationId(value); rememberId(value)
    const restored = result.messages.filter(message => message.content || message.role === 'user').map(message => ({ ...message, id: id() }))
    if (result.running && result.operation?.status === 'running') {
      const op = result.operation
      if (op.prompt) restored.push({id:op.id+'-question',role:'user',content:op.prompt})
      if (op.partial) restored.push({id:op.id+'-partial',role:'assistant',content:op.partial})
    }
    if (result.pending?.user_message) restored.push({ id: `pending-${result.pending.approval_id}`, role: 'user', content: result.pending.user_message })
    setInterrupted(result.operation?.status === 'interrupted' ? result.operation : null)
    setMessages(restored)
    setReview(result.pending)
    setRestoredPhase(result.operation?.phase ?? (result.operation?.partial ? 'writing' : 'waiting'))
    setServerRunning(result.running)
    if (result.operation?.writes.length) {
      setNotice(tr('最近一次执行的数据库回执：', 'Latest database receipt: ') + result.operation.writes.map(item => `${item.id} · ${item.visibility}/${item.publication_status}`).join('；'))
    } else { setNotice('') }
    follow.current = true;setAwayFromLatest(false)
  }
  async function listAndLoad(preferred?: string | null) {
    let list = (await agentApi.conversations()).items
    let selected = list.some(item => item.conversation_id === preferred) ? preferred! : list[0]?.conversation_id
    if (!selected) {
      selected = (await agentApi.createConversation()).conversation_id
      list = (await agentApi.conversations()).items
    }
    if (!alive.current) return
    setConversations(list)
    await loadConversation(selected)
    if (alive.current) setReady(true)
  }
  async function operation(work: () => Promise<void>) {
    if (busyRef.current) return
    busyRef.current = true; setBusy(true); setError(''); setNotice('')
    try { await work() } catch (reason) { fail(reason) }
    finally { busyRef.current = false; if (alive.current) setBusy(false) }
  }
  const initialize = () => operation(async () => {
    setReady(false); setInterrupted(null); setMessages([]); setReview(null); setConversationId('')
    let identity
    try { identity = await agentApi.me() }
    catch (reason) {
      if (reason instanceof AgentApiError && reason.status === 401) identity = await agentApi.guest()
      else throw reason
    }
    if (!alive.current) return
    setRole(identity.role)
    await listAndLoad(savedId())
  })
  useEffect(() => {
    const changed = () => { authReload.current = true; abort.current?.abort(); setReady(false); setInterrupted(null); setMessages([]); setReview(null); setConversations([]); setConversationId(''); setRole('guest'); setQuestionsOpen(false); setAuthVersion(n => n + 1) }
    const storage = (event: StorageEvent) => { if (event.key === 'auth_change') changed() }
    window.addEventListener(AUTH_EVENT, changed); window.addEventListener('storage', storage)
    return () => { window.removeEventListener(AUTH_EVENT, changed); window.removeEventListener('storage', storage) }
  }, [])
  useEffect(() => { if (authReload.current && !busy && (open || standalone)) { authReload.current = false; void initialize() } }, [authVersion, busy, open, standalone])
  const launch = useChatEntry(() => { setOpen(true); if (!ready) void initialize() })

  async function runStream(run: (onEvent: (event: AgentEvent) => void, signal: AbortSignal) => Promise<void>) {
    const controller = new AbortController()
    abort.current = controller
    setPhase('waiting'); setWritingId('')
    let assistantId = ''
    const onEvent = (event: AgentEvent) => {
      if (!alive.current) return
      if (event.type === 'preparing_status') {
        setPhase('waiting')
      } else if (event.type === 'image_status') {
        setPhase(event.action === 'generate_image' ? 'generating' : 'analyzing')
      } else if (event.type === 'search_status') {
        setPhase('searching')
      } else if (event.type === 'message_start') {
        setNotice('')
        const nextId = id()
        assistantId = nextId
        setWritingId(nextId)
        setMessages(previous => [...previous, { id: nextId, role: 'assistant', content: '' }])
      } else if (event.type === 'delta') {
        setPhase('writing')
        const target = assistantId
        setMessages(previous => previous.map(message => message.id === target ? { ...message, content: message.content + event.text, deltaEnds: [...(message.deltaEnds || []), message.content.length + event.text.length] } : message))
      } else if (event.type === 'done') {
        setPhase('idle')
        setNotice('')
        const target = assistantId
        setMessages(previous => target ? previous.map(message => message.id === target ? { ...message, content: event.answer, deltaEnds: undefined } : message)
          : [...previous, { id: id(), role: 'assistant', content: event.answer }])
        setReview(null)
      } else if (event.type === 'approval_required') {
        setPhase('idle'); setReview(event)
      } else if (event.type === 'error') {
        throw new AgentApiError(event.code === 'unauthorized' ? 401 : event.code === 'conflict' ? 409 : 503, event.message)
      }
    }
    try {
      await run(onEvent, controller.signal)
      await loadConversation(conversationId)
      const list = await agentApi.conversations()
      if (alive.current) setConversations(list.items)
    } catch (reason) {
      // 请求响应丢失不等于写入失败。只读刷新服务端状态，不自动重发消息或审批。
      if (!alive.current) return
      if (reason instanceof AgentApiError && reason.status === 401) throw reason
      try {
        const result = await agentApi.conversation(conversationId)
        if (!alive.current) return
        applyConversation(conversationId, result)
        if (result.running || controller.signal.aborted) return
      }
      catch (recoveryError) {
        if (recoveryError instanceof AgentApiError && (recoveryError.status === 401 || recoveryError.status === 403)) throw recoveryError
        setNotice(tr('暂时无法核对服务端状态，请联网后刷新，勿重复提交写入。', 'Cannot check server state. Reconnect and refresh before submitting again.'))
      }
      if (!controller.signal.aborted) throw reason
    } finally {
      abort.current = null
      if (alive.current) { setPhase('idle'); setWritingId('') }
    }
  }
  function send(value = text) {
    if (voice.inputActive || (!value.trim() && !attachment && !archive && !documentFile) || !ready || busyRef.current || serverRunning || pending || preparingImage) return
    if(documentFile && wantsArchive(value)){
      setPendingFile({file:documentFile,message:value})
      setLibrary('archives')
      return
    }
    void operation(async () => {
      const picture = attachment ? await agentApi.uploadImage(conversationId, attachment.blob) : null
      const question = value.trim() || (documentFile?'解析这个文档说了什么。':archive?'请帮我解读这份档案，列出关键内容和原文位置。':'请描述并分析这张图片。')
      let temporary: string | undefined
      if(documentFile){
        const res=await fetch('/agent-api/policies?transient=true&name='+encodeURIComponent(documentFile.name),{method:'POST',body:documentFile,credentials:'include',headers:{'X-Agent-Request':'1','Content-Type':'application/octet-stream'}})
        const result=await res.json().catch(()=>({}))
        if(!res.ok)throw Error(result.detail||'附件解析失败，请重试')
        temporary=result.content
      }
      const shown = question + (archive?'\n\n[本轮档案](/agent-api/policies/'+archive.id+'/view)':'') + (picture ? '\n\n![上传的图片](' + picture.url + ')' : '')
      setText(''); setAttachment(null); follow.current = true
      setMessages(previous => [...previous, { id: id(), role: 'user', content: shown }])
      await runStream((onEvent, signal) => agentApi.send(conversationId, question, onEvent, signal, picture?.id, archive?.id,temporary))
      setDocumentFile(undefined)
      setArchive(undefined)
    })
  }
  function changeDraft(index: number, patch: Partial<Draft>) {
    setConfirmed(false)
    setDraftDirty(true)
    setDrafts(previous => previous.map((item, i) => i === index ? { ...item, ...patch } : item))
  }
  const approve = () => {
    if (!pending || !confirmed) return
    void operation(async () => {
      const decisions = toDecisions(drafts)
      await runStream((onEvent, signal) => agentApi.review(conversationId, pending.approval_id, decisions, onEvent, signal))
    })
  }

  const launcherRef = useFloatingLauncher(!standalone)
  const pageRef = useRef<HTMLElement>(null)
  const firstInitialize = useRef(initialize)
  useEffect(() => { if (initialOpen && !standalone) void firstInitialize.current() }, [initialOpen, standalone])
  useEffect(() => {
    if (!standalone) return
    void firstInitialize.current()
    const previousTitle = document.title
    document.title = 'Evan · Agent'
    const viewport = window.visualViewport
    document.documentElement.classList.add(styles.viewportLock)
    const resize = () => {
      const page = pageRef.current
      if (!page) return
      page.style.setProperty('--chat-height', (viewport?.height ?? window.innerHeight) + 'px')
      page.style.setProperty('--chat-top', (viewport?.offsetTop ?? 0) + 'px')
      if (follow.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
    }
    resize()
    viewport?.addEventListener('resize', resize)
    viewport?.addEventListener('scroll', resize)
    window.addEventListener('resize', resize)
    return () => {
      viewport?.removeEventListener('resize', resize)
      viewport?.removeEventListener('scroll', resize)
      window.removeEventListener('resize', resize)
      document.documentElement.classList.remove(styles.viewportLock)
      document.title = previousTitle
    }
  }, [standalone])

  const closeManager = () => { setControlsOpen(false); setRenaming(''); setNameDraft(''); setLoginOpen(false); setPassword('') }
  const openKnowledge = () => {
    closeManager()
    setPendingFile(undefined)
    setLibrary('knowledge')
  }
  const manager = <Drawer push={false} open={controlsOpen} onClose={closeManager} title={tr('我的会话', 'Conversations')} placement="left" width="min(350px, 92vw)">
    <div className={styles.manager}>
      <Button type="primary" block icon={<PlusOutlined />} disabled={!ready || busy || conversations.length >= 3} onClick={() => void operation(async () => {
        const latest = (await agentApi.conversations()).items
        if (latest.length >= 3) { setConversations(latest); return }
        const next = await agentApi.createConversation(); await listAndLoad(next.conversation_id); closeManager()
      })}>{conversations.length >= 3 ? tr('已达 3 个会话，请先删除一个', 'Delete a chat to start another') : tr('开始新会话', 'New conversation')}</Button>
      {error && <Alert type="error" showIcon message={error} />}
      {dialogHolder}
      <div className={styles.threadList}>
        {conversations.map((item, index) => {
          const key=item.conversation_id
          const active=key===conversationId
          const title=item.title || tr('聊天','Chat')+' '+(index+1)
          const remove=(clear:boolean)=>dialogs.confirm({
            title:(clear?tr('清空内容','Clear messages'):tr('删除会话','Delete conversation'))+' · '+title,
            content:clear?tr('保留会话名称，移除消息和待审批事项。','Keep the chat name and remove messages and pending approvals.'):tr('永久移除这段聊天和待审批事项。','Permanently remove this chat and pending approvals.'),
            okText:tr('确认','Confirm'),cancelText:tr('取消','Cancel'),okButtonProps:{danger:true},
            onOk:()=>operation(async()=>{
              if(clear)await agentApi.clear(key)
              else await agentApi.deleteConversation(key)
              await listAndLoad(active&&!clear?undefined:conversationId)
              setNotice(clear?tr('内容已清空','Messages cleared'):tr('会话已删除','Conversation deleted'))
            })
          })
          return <div key={key} className={styles.threadRow} data-current={active}>
            {renaming===key ? <form className={styles.threadRename} onSubmit={event=>{
              event.preventDefault()
              if(!nameDraft.trim())return
              void operation(async()=>{
                const value=nameDraft.trim()
                await agentApi.renameConversation(key,value)
                setConversations(list=>list.map(row=>row.conversation_id===key?{...row,title:value}:row))
                setRenaming('')
              })
            }}>
              <Input autoFocus aria-label={tr('会话名称','Conversation name')} maxLength={60} value={nameDraft}
                onChange={event=>setNameDraft(event.target.value)} onPressEnter={event=>{if(event.nativeEvent.isComposing)event.preventDefault()}}
                onKeyDown={event=>{if(event.key==='Escape')setRenaming('')}}/>
              <Button htmlType="submit" disabled={busy||!nameDraft.trim()}>{tr('保存','Save')}</Button>
              <Button type="text" onClick={()=>setRenaming('')}>{tr('取消','Cancel')}</Button>
            </form> : <>
              <button type="button" className={styles.threadPick} disabled={busy} aria-current={active?'true':undefined}
                onClick={()=>void operation(async()=>{await loadConversation(key);closeManager()})}>
                <CommentOutlined/><span><strong>{title}</strong><small>{active?tr('当前会话 · ','Current · '):''}{item.message_count}{tr(' 条消息',' messages')}</small></span>
              </button>
              <Dropdown trigger={['click']} menu={{items:[
                {key:'rename',label:tr('重命名','Rename'),icon:<EditOutlined/>},
                {key:'clear',label:tr('清空内容','Clear messages'),disabled:active&&serverRunning},
                {type:'divider'},
                {key:'delete',label:tr('删除会话','Delete conversation'),danger:true,icon:<DeleteOutlined/>,disabled:active&&serverRunning}
              ],onClick:({key:choice})=>{if(choice==='rename'){setNameDraft(title);setRenaming(key)}else remove(choice==='clear')}}}>
                <Button type="text" disabled={busy} aria-label={tr('操作：','Actions: ')+title} icon={<MoreOutlined/>}/>
              </Dropdown>
            </>}
          </div>
        })}
      </div>
      <section className={styles.accountSection}><h3>{tr('账号与资料', 'Account & knowledge')}</h3><div className={styles.accountTools}>
        <Button icon={<ReloadOutlined />} disabled={busy} onClick={() => ready ? void operation(() => listAndLoad(conversationId)) : void initialize()}>{tr('刷新','Refresh')}</Button>
        {role === 'owner' && <Button disabled={busy} onClick={() => { closeManager(); setQuestionsOpen(true) }}>访客提问</Button>}
        {role === 'owner' && <Button disabled={busy || serverRunning} onClick={openKnowledge}>{tr('知识库', 'Knowledge')}</Button>}
        {role === 'owner' ? <Button icon={<LogoutOutlined />} disabled={busy} onClick={() => void operation(async () => {
          await agentApi.logout(); authReload.current = false; closeManager(); setMessages([]); setReview(null); setReady(false); setRole('guest'); setConversationId(''); setConversations([])
          await agentApi.guest(); await listAndLoad()
        })}>{tr('退出', 'Log out')}</Button> : <Button icon={<LoginOutlined />} disabled={busy} onClick={() => { setLoginOpen(!loginOpen); setPassword('') }}>{tr('本人登录', 'Owner login')}</Button>}
      </div>
      {loginOpen && <form className={styles.accountLogin} onSubmit={event => { event.preventDefault(); void operation(async () => {
        try {
          await loginAdmin({ username: blogUsername, password })
          const result = await agentApi.me()
          authReload.current = false
          setReady(false); setRole(result.role); setMessages([]); setReview(null); setConversations([]); setConversationId(''); closeManager()
          await listAndLoad()
        } finally { setPassword('') }
      }) }}>
        <label htmlFor="agent-username">{tr('博客管理员账号', 'Blog administrator')}</label>
        <Input id="agent-username" autoComplete="username" value={blogUsername} onChange={event => setBlogUsername(event.target.value)} disabled={busy} />
        <label htmlFor="agent-password">{tr('密码', 'Password')}</label>
        <div className={styles.row}><Input.Password id="agent-password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} disabled={busy} />
          <Button htmlType="submit" type="primary" loading={busy} disabled={!blogUsername || !password || busy}>{tr('登录', 'Log in')}</Button></div>
        <p className={styles.muted}>{tr('与博客使用同一账号，登录和退出会同步。', 'Use the same blog account. Sign-in and sign-out are shared.')}</p>
      </form>}
      </section>
    </div>
  </Drawer>
  const inputField = <Input.TextArea aria-label={tr('输入消息', 'Message')} placeholder={pending ? tr('请先处理待确认事项', 'Please review the pending changes') : mobileVoice ? tr('轻点打字，长按说话…', 'Tap to type, hold to talk…') : tr('问问我的经历、项目，或聊点别的…', 'Ask about my experience, projects, or anything else…')}
          autoSize={{ minRows: 1, maxRows: 5 }} value={text} disabled={!ready || busy || serverRunning || !!pending} onChange={event => setText(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter' && !window.matchMedia('(pointer: coarse)').matches && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); send() } }} />
  const activityPhase = serverRunning ? restoredPhase ?? 'waiting' : phase
  const chatBody = <>
      {manager}
      {open && ready && callOpen && <VoiceCall chat={conversationId} name={role==='owner'?'小磊':'Evan'} english={language !== 'zh'} close={()=>{setCallOpen(false);void loadConversation(conversationId).catch(fail)}} refresh={()=>void loadConversation(conversationId).catch(fail)}/>}
      <div className={styles.alerts}>
        {error && <Alert type="error" showIcon message={error} action={<Button size="small" disabled={busy} onClick={() => void initialize()}>{tr('重新连接', 'Reconnect')}</Button>} />}
        {notice && <Alert type="info" showIcon message={notice} />}
      </div>
      <div className={styles.timeline} ref={scroll} onScroll={event => { const target = event.currentTarget; follow.current = target.scrollHeight - target.scrollTop - target.clientHeight < 90; setAwayFromLatest(!follow.current) }}>
        {!ready && busy && <div className={styles.empty}><Spin /><p>{tr('正在连接…', 'Connecting…')}</p></div>}
        {ready && messages.length === 0 && !interrupted && !pending && <div className={styles.empty}>
          <div className={styles.emblem}><svg className={styles.trail} viewBox="0 0 190 60" aria-hidden="true"><path d="M2 48C28 50 65 49 65 32C65 16 41 17 45 33C50 49 93 44 141 15" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round" /></svg><SignalMark /></div>
          <h2>{role === 'owner' ? tr('你好，我是小磊', 'Hi, I’m Xiaolei') : tr('你好，我是 Evan。', 'Hi, I’m Evan.')}</h2>
          <p>{role === 'owner'
            ? tr('我是你的私人助手，可以帮你查找和整理个人资料。你想记住的事，我会在你确认后保存。', 'I’m your personal assistant. I can find and organize your records, and I’ll ask for your approval before saving a new memory.')
            : tr('我是 Evan 的 AI 数字分身。想了解我的经历、项目，或者聊聊工作之外的兴趣，都可以从这里开始。', 'I’m Evan’s AI representative. Ask about my work, the projects I’ve built, or what I enjoy outside of work.')}</p>
        </div>}
        <div role="log" aria-label={tr('聊天记录', 'Conversation')} aria-live="off">
          {messages.filter(message => message.content || message.role === 'user').map(message => <article key={message.id} className={`${styles.message} ${message.role === 'user' ? styles.user : styles.assistant} ${message.id === writingId && phase === 'writing' ? styles.writing : ''}`}>
            {message.role === 'assistant' && <div className={styles.speaker}><SignalMark />{role === 'owner' ? '小磊' : 'Evan · AI'}</div>}
            <div className={styles.markdown}>{message.role === 'user' ? <UserContent text={message.content} conversation={conversationId} /> : message.content ? <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={message.deltaEnds?.length && message.id === writingId && phase === 'writing' ? [[revealStream, message.deltaEnds]] : []} skipHtml components={{ img: props => <ChatImage src={props.src} alt={props.alt} conversation={conversationId} />, a: props => <a href={props.href} target="_blank" rel="noopener noreferrer">{props.children}</a> }}>{message.content}</ReactMarkdown> : <span className={styles.muted}>{tr('正在组织回答…', 'Preparing a reply…')}</span>}</div>
          {message.role === 'assistant' && message.content.trim() && !busy && !serverRunning && <button
              type="button" className={voiceStyles.listen} disabled={voice.inputActive}
              aria-label={voice.reading === message.id ? tr('停止朗读', 'Stop reading') : tr('朗读', 'Listen')} aria-pressed={voice.reading === message.id}
              onClick={() => voice.read(message.id, message.content)}>
              {voice.reading === message.id ? voice.phase === 'loading' ? <LoadingOutlined /> : <StopOutlined /> : <SoundOutlined />}
              {voice.reading === message.id ? tr('停止朗读', 'Stop reading') : tr('朗读', 'Listen')}
            </button>}
          </article>)}
          {ready && interrupted && <section className={voiceStyles.recovery}>
            <strong>{tr('上一轮对话已中断','Last turn interrupted')}</strong>
            {interrupted.prompt ? <p>{interrupted.prompt}</p> : <p>{tr('这条旧记录没有保存原问题。','This older turn has no saved question.')}</p>}
            {interrupted.partial && <blockquote>{interrupted.partial}</blockquote>}
            {interrupted.prompt && (interrupted.retryable && !interrupted.writes.length
              ? <button disabled={busy || serverRunning || !!pending} onClick={()=>void operation(async()=>{
                  const old = interrupted
                  await runStream((event,signal)=>agentApi.retry(conversationId,old.id,old.prompt!,event,signal))
                })}>{tr('重新发送','Resend')}</button>
              : <><small>{tr('请先核对已执行的操作；涉及附件时请重新选择。','Check completed actions and reselect any attachments.')}</small><br/><button disabled={busy || serverRunning} onClick={()=>setText(interrupted.prompt || '')}>{tr('复制到输入框','Copy to composer')}</button></>)}
          </section>}
        </div>
        {(['waiting', 'searching', 'analyzing', 'generating'].includes(activityPhase)) && <div className={styles.activity} role="status">
          {activityPhase === 'searching' ? <span className={styles.scan} aria-hidden="true"><GlobalOutlined /></span>
            : <span className={styles.wave} aria-hidden="true"><i /><i /><i /><i /><i /></span>}
          {activityPhase === 'generating' ? tr('正在生成图片…', 'Generating an image…') : activityPhase === 'analyzing' ? tr('正在识别图片…', 'Reading the image…') : activityPhase === 'searching' ? tr('正在联网查找资料', 'Searching the web') : tr('正在整理回答', 'Preparing a reply')}
        </div>}
        {pending && role === 'owner' && <section className={styles.review} aria-label={tr('长期记忆审批', 'Memory review')}>
          <h2>{tr('确认这次记忆', 'Review this memory')}</h2>
          <p className={styles.muted}>{tr('资料尚未写入。补充内容并核对公开范围后，再确认保存。', 'Nothing has been saved yet. Review the content and visibility before confirming.')}</p>
          {pending.action_requests.map((action, index) => {
            const draft = drafts[index]
            if (!draft) return null
            return <fieldset key={`${pending.approval_id}-${index}`} className={styles.reviewItem} disabled={busy}>
              <legend>{action.name === 'save_personal_memory' ? tr('新增资料', 'New memory') : tr('更新资料', 'Update memory')} {pending.action_requests.length > 1 ? index + 1 : ''}</legend>
              {action.args.entry_id && <p className={styles.recordId}>ID: {action.args.entry_id}</p>}
              <label htmlFor={`memory-content-${index}`}>{tr('拟保存内容', 'Proposed content')}</label>
              <Input.TextArea id={`memory-content-${index}`} autoSize={{ minRows: 3, maxRows: 9 }} maxLength={16000} value={draft.content} disabled={busy || draft.reject} onChange={event => changeDraft(index, { content: event.target.value })} />
              <Collapse ghost className={styles.extraFields} items={[{ key: 'extras', label: tr('补充信息（可选）', 'Additional details (optional)'), children: <div className={styles.fieldGrid}>
                {['公司', '职位', '行业', '薪酬', '待遇', '其他补充'].map((label, fieldIndex) => <label key={label}>{tr(label, ['Company', 'Role', 'Industry', 'Salary', 'Benefits', 'Other details'][fieldIndex])}
                  <Input value={draft.extras[label] ?? ''} maxLength={500} disabled={busy || draft.reject} onChange={event => changeDraft(index, { extras: { ...draft.extras, [label]: event.target.value } })} /></label>)}
              </div> }]} />
              <div className={styles.fieldGrid}>
                <label>{tr('公开范围', 'Visibility')}<Select aria-label={tr('公开范围', 'Visibility')} value={draft.visibility} disabled={busy || draft.reject} onChange={value => changeDraft(index, { visibility: value })}
                  options={[...(action.name === 'update_personal_memory' ? [{ value: 'keep', label: tr('保留原设置', 'Keep current') }] : []), { value: 'public', label: tr('公开', 'Public') }, { value: 'private', label: tr('仅本人', 'Private') }]} /></label>
                <label>{tr('发布状态', 'Publication')}<Select aria-label={tr('发布状态', 'Publication')} value={draft.status} disabled={busy || draft.reject} onChange={value => changeDraft(index, { status: value })}
                  options={[...(action.name === 'update_personal_memory' ? [{ value: 'keep', label: tr('保留原设置', 'Keep current') }] : []), { value: 'published', label: tr('已发布 · 可检索', 'Published') }, { value: 'draft', label: tr('草稿', 'Draft') }, { value: 'archived', label: tr('归档', 'Archived') }]} /></label>
              </div>
              {Object.values(draft.extras).some(value => value.trim()) && <details className={styles.preview}><summary>{tr('查看完整保存内容', 'Preview complete content')}</summary><pre>{combined(draft)}</pre></details>}
              {draft.visibility === 'public' && draft.status === 'published' && !draft.reject && <p className={styles.publicNotice}>{tr('整条资料将对访客可查询，包括你补充的薪酬或待遇。', 'Visitors can query the entire record, including any salary or benefits you add.')}</p>}
              <Checkbox checked={draft.reject} disabled={busy} onChange={event => changeDraft(index, { reject: event.target.checked })}>{tr('拒绝这条写入', 'Reject this item')}</Checkbox>
            </fieldset>
          })}
          <Checkbox checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)}>{tr('我已核对内容、公开范围和发布状态', 'I have reviewed the content, visibility and publication status')}</Checkbox>
          {draftDirty && <p className={styles.muted}>{tr('补充内容尚未暂存。暂存后刷新页面可恢复，仍需确认才会写入资料库。', 'Unsaved edits. Save a review draft to restore it after refresh; confirmation is still required.')}</p>}
          <div className={styles.reviewActions}>
            <Button disabled={busy || serverRunning || !draftDirty} onClick={() => void operation(async () => {
              await agentApi.saveReviewDraft(conversationId, pending.approval_id, toDecisions(drafts))
              setDraftDirty(false)
              setNotice(tr('审批草稿已暂存；尚未写入个人资料，刷新后可恢复。', 'Review draft saved. No personal record has been written; you can restore it after refresh.'))
            })}>{tr('暂存补充', 'Save review draft')}</Button>
            <Button disabled={busy} onClick={() => void operation(async () => { await agentApi.cancelReview(conversationId, pending.approval_id); await loadConversation(conversationId); setNotice(tr('已取消本次待审批写入。', 'Pending changes cancelled.')) })}>{tr('取消本次写入', 'Cancel changes')}</Button>
            <Button type="primary" loading={busy} disabled={serverRunning || !confirmed || drafts.some(draft => !draft.reject && (!draft.content.trim() || combined(draft).length > 20000))} onClick={approve}>{tr('确认处理', 'Confirm decisions')}</Button>
          </div>
        </section>}
      </div>
      {awayFromLatest && <div className={styles.jumpRail}><button type="button" onClick={()=>{
        const node=scroll.current
        if(node){follow.current=true;node.scrollTop=node.scrollHeight;setAwayFromLatest(false)}
      }}><ArrowDownOutlined/> {tr('回到最新消息','Latest message')}</button></div>}
      <div className={`${styles.composer} ${voiceStyles.composerDock}`}>
        <input ref={documentInput} type="file" hidden accept={formats} onChange={e=>{const file=e.target.files?.[0];if(file){setArchive(undefined);setAttachment(null);setDocumentFile(file)}e.target.value=''}}/>
        {documentFile&&role==='owner'&&<Tag closable={!busy} onClose={()=>setDocumentFile(undefined)} icon={<FileTextOutlined/>}>{documentFile.name}</Tag>}
        {archive && role==='owner' && <Tag closable={!busy} onClose={()=>setArchive(undefined)} icon={<FileTextOutlined/>}>{archive.title}</Tag>}
        {attachment && <div className={styles.imagePreview}><img src={attachment.url} alt="待发送图片" /><Button disabled={busy} onClick={() => setAttachment(null)}>移除</Button></div>}
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async event => {
          const file = event.target.files?.[0]; event.target.value = ''
          if (!file) return
          const epoch = imageEpoch.current
          setPreparingImage(true)
          try { const blob = await prepareImage(file); if (alive.current && imageEpoch.current === epoch) setAttachment({ blob, url: URL.createObjectURL(blob) }) }
          catch (reason) { setError(reason instanceof Error ? reason.message : '图片处理失败') }
          finally { setPreparingImage(false) }
        }} />
        {!mobileVoice && voice.inputActive && <div className={voiceStyles.strip}>
          <span className={voiceStyles.wave} data-live={voice.phase === 'recording'} aria-hidden="true"><i/><i/><i/><i/><i/></span>
          <span role="status">{voice.phase === 'recording' ? tr('录音中 · 点完成转文字', 'Recording · tap Done')
            : voice.phase === 'transcribing' ? tr('正在转成文字…', 'Transcribing…') : tr('等待麦克风权限…', 'Waiting for microphone…')}</span>
          <button type="button" onClick={voice.stop} aria-label={tr('取消录音或识别','Cancel recording or transcription')}><CloseOutlined/></button>
        </div>}
        <div className={voiceStyles.dock}>
          {mobileVoice ? <button type="button" className={voiceStyles.tool} aria-label={tr('语音通话','Voice call')} disabled={!ready || busy || pending !== null || serverRunning || voice.inputActive} onClick={()=>{voice.stop();setCallOpen(true)}}><PhoneOutlined/></button> :
            <button type="button" className={voiceStyles.tool} aria-label={voice.phase === 'recording' ? tr('完成','Done') : tr('语音','Voice')} aria-pressed={voice.phase === 'recording'}
              title={tr('点击开始或完成，也可以按住说话', 'Tap to start or finish, or hold to talk')}
              disabled={!ready || busy || serverRunning || !!pending || voice.phase === 'transcribing'}
              onPointerDown={event => {
                ignoreVoiceClick.current = false
                pressTime.current = 0
                if (event.button !== 0 || voice.inputActive) return
                pressTime.current = performance.now()
                event.currentTarget.setPointerCapture(event.pointerId)
                voice.record()
                ignoreVoiceClick.current = true
              }}
              onPointerUp={() => {
                if (pressTime.current && performance.now() - pressTime.current > 350) {
                  if (voice.phase === 'recording') voice.record()
                  else voice.stop()
                }
                pressTime.current = 0
              }}
              onPointerCancel={() => { pressTime.current = 0; voice.stop() }}
              onClick={event => {
                if (event.detail > 0 && ignoreVoiceClick.current) { ignoreVoiceClick.current = false; return }
                if (voice.phase !== 'permission') voice.record()
              }}>
              {voice.phase === 'recording' ? <StopOutlined/> : <AudioOutlined/>}
            </button>}
          <div className={voiceStyles.field}>
        {mobileVoice ? <HoldToTalk key={conversationId + ':' + authVersion + ':' + open} voice={voice} english={language !== 'zh'} disabled={!ready || busy || serverRunning || !!pending}>{inputField}</HoldToTalk> : inputField}
          </div>
          <Dropdown placement="topRight" trigger={['click']} menu={{items:[
            ...(role === 'owner' ? [{key:'document', label:tr('选择文档','Choose document'), icon:<FileTextOutlined/>}] : []),
            {key:'image', label:tr('选择图片','Choose image'), icon:<PictureOutlined/>}
          ], onClick:({key})=> (key === 'document' ? documentInput : fileInput).current?.click()}}>
            <button className={voiceStyles.tool} type="button" aria-label={tr('添加附件','Add attachment')} aria-haspopup="menu"
              disabled={!ready || busy || serverRunning || !!pending || preparingImage || voice.inputActive}>
              {preparingImage ? <LoadingOutlined/> : <PlusOutlined/>}
            </button>
          </Dropdown>
          {busy && abort.current ? <Button className={styles.sendControl} aria-label={tr('停止接收', 'Stop response')} title={tr('停止接收', 'Stop response')} icon={<StopOutlined />} onClick={() => abort.current?.abort()} />
            : (!mobileVoice || text.trim() || attachment || archive || documentFile) && <Button className={styles.sendControl} aria-label={tr('发送', 'Send')} title={tr('发送', 'Send')} type="primary" icon={<SendOutlined />} disabled={voice.inputActive || !ready || busy || serverRunning || !!pending || preparingImage || (!text.trim() && !attachment && !archive && !documentFile)} onClick={() => send()} />}
        </div>

      </div>
  </>
  const guestQuestionPanel = role === 'owner' && <GuestQuestions open={questionsOpen} onClose={() => setQuestionsOpen(false)} />
  const knowledge = open && library && role === 'owner' && <LibraryDrawer initialTab={library} onClose={()=>setLibrary(null)} onExpired={knowledgeExpired}
    pendingFile={pendingFile} onSelect={selectArchive} onSaved={title=>{if(pendingFile){setNotice('已记入个人档案：'+title);setDocumentFile(undefined);setText('');setPendingFile(undefined)}}}/>
  const assistantName = role === 'owner' ? tr('小磊', 'Xiaolei') : 'Evan'
  const assistantIdentity = <>
    <span className={styles.drawerMark} aria-hidden="true"><SignalMark/></span>
    <span>{assistantName}</span>
  </>
  const navigationActions = <>
          {!mobileVoice && <button type="button" aria-label={tr('语音通话','Voice call')} disabled={!ready || busy || !!pending || serverRunning} onClick={()=>{voice.stop();setCallOpen(true)}}><PhoneOutlined/></button>}
          {role === 'owner' && <button type="button" disabled={busy || serverRunning}
            onClick={openKnowledge}><span className={styles.navLabel}>{tr('知识库', 'Knowledge')}</span></button>}
          <button type="button" aria-expanded={controlsOpen} onClick={() => setControlsOpen(!controlsOpen)}><span className={styles.navLabel}>{tr('会话', 'Chat options')}</span></button>
  </>
  if (standalone) return <main ref={pageRef} className={styles.page}>
    <div className={styles.pageInner}>
      <header className={styles.pageHeader}>
        <h1 className={styles.headerName}>{assistantIdentity}</h1>
        <nav className={styles.pageNav}>
          {navigationActions}
          <a href="/"><ArrowLeftOutlined /> {tr('博客', 'Blog')}</a>
        </nav>
      </header>
      {chatBody}
    </div>
    {knowledge}
    {guestQuestionPanel}
  </main>

  return <>
    {guestQuestionPanel}
    {createPortal(<Button ref={launcherRef} className={styles.launcher} type="primary" size="large" icon={<CommentOutlined />} onClick={launch} aria-label={tr('打开 AI 聊天', 'Open AI chat')}>
      {tr('和我聊聊', 'Chat with me')}
    </Button>, document.body)}
    <Drawer push={false} rootClassName={styles.chatDrawer} open={open} onClose={() => { setOpen(false); setLoginOpen(false); setPassword('') }} width="min(520px, 100vw)" extra={<nav className={styles.pageNav}>{navigationActions}<a className={styles.fullscreenLink} href="/chat" aria-label={tr('全屏聊天','Full screen')} title={tr('全屏聊天','Full screen')}><FullscreenOutlined/></a></nav>}
      title={<div className={styles.headerName}>{assistantIdentity}</div>} styles={{ body: { padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' } }}>
      {chatBody}
    </Drawer>
    {knowledge}
  </>
}
