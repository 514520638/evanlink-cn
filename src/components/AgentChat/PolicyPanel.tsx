import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Input, Modal, Popconfirm, Spin, Upload } from 'antd'
import { ArrowLeftOutlined, CloudUploadOutlined, DownloadOutlined, FileTextOutlined, LockOutlined } from '@ant-design/icons'
import { archiveFields } from './archiveIntent'
import styles from './PolicyPanel.module.css'

type Policy = { visibility?:"private"|"public"; validity?:string; updated_at?:string; effective_on?:string; expires_on?:string; insurer?:string; category?:string; id: string; name: string; title: string; state: string; note: string }
type Preview = { count: number; sample: [string, string][] }
type Filter = 'all' | 'draft' | 'confirmed'
const base = '/agent-api/policies'
export const formats = '.pdf,.docx,.xlsx,.xls,.pptx,.odt,.ods,.odp,.txt,.md,.csv,.tsv,.doc,.ppt,.rtf,.png,.jpg,.jpeg,.webp,.heic,.heif'
const filters: [Filter, string][] = [['all', '全部'], ['draft', '待核对'], ['confirmed', '已确认']]

async function request<T>(path: string, method = 'GET', body?: BodyInit, signal?: AbortSignal): Promise<T> {
  const response = await fetch(base + path, {
    method, body, signal, credentials: 'include', cache: 'no-store',
    headers: { 'X-Agent-Request': '1', 'Content-Type': body instanceof File ? 'application/octet-stream' : 'application/json' },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail :
    response.status === 413 ? '文件过大，请拆分后重新上传。' : '请求失败，请检查登录状态并重试。')
  return data as T
}

export function PolicyPanel({ onSelect, pendingFile, onState, onSaved }: { onSelect: (doc: {id:string; title:string}) => void; pendingFile?:{file:File;message:string};onState:(dirty:boolean,busy:boolean)=>void;onSaved?:(title:string)=>void }) {
  const [items, setItems] = useState<Policy[]>([])
  const [editing, edit] = useState<Policy|undefined>(()=>pendingFile?{id:'',name:pendingFile.file.name,state:'draft',...archiveFields(pendingFile.message,pendingFile.file.name)}:undefined)
  const [filter, setFilter] = useState<Filter>('all')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notice, info] = useState('')
  const [failure, fail] = useState('')
  const [preview, setPreview] = useState<Preview>()
  const lock = useRef(false)
  const [modal, holder] = Modal.useModal()
  const original = items.find(p => p.id === editing?.id)
  const dirty = editing && (pendingFile || (original && JSON.stringify(editing)!==JSON.stringify(original)))

  useEffect(()=>onState(Boolean(dirty),busy),[dirty,busy,onState])
  useEffect(() => {
    const abort = new AbortController()
    request<{items: Policy[]}>('', 'GET', undefined, abort.signal).then(data => setItems(data.items))
      .catch(e => { if (!abort.signal.aborted) fail(e.message) })
      .finally(() => { if (!abort.signal.aborted) setLoading(false) })
    return () => abort.abort()
  }, [])

  useEffect(() => {
    if (!editing?.id) return
    const abort = new AbortController()
    request<Preview>('/' + editing.id + '/preview', 'GET', undefined, abort.signal).then(setPreview)
      .catch(() => { if (!abort.signal.aborted) fail('文档摘录读取失败，请下载原件核对。') })
    return () => abort.abort()
  }, [editing?.id])

  function leave(next: () => void) {
    if (lock.current) return
    if (dirty) modal.confirm({title:'放弃本次修改？',content:'已上传的原件会保留。',okText:'放弃修改',cancelText:'继续核对',onOk:next})
    else next()
  }

  async function run(action: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setBusy(true); fail(''); info('')
    try { await action() } catch (e) { fail(e instanceof Error ? e.message : '请求失败，请重试。') }
    finally { lock.current = false; setBusy(false) }
  }
  async function refresh() {
    const {items: rows} = await request<{items: Policy[]}>('')
    setItems(rows)
    return rows
  }
  function review(policy: Policy) {
    setPreview(undefined); edit({...policy}); fail(''); info('')
  }
  async function upload(file: File) {
    const result = await request<{id:string;duplicate:boolean;recognized:boolean;readable:boolean}>('?name='+encodeURIComponent(file.name),'POST',file)
    const row = (await refresh()).find(p=>p.id===result.id)
    if (!row) throw Error('原件已接收，请重新打开列表核对。')
    review(row)
    info(result.duplicate ? '这份原件已在档案中。' : result.recognized ? '已识别出保险条款，请核对摘录和文档名称。' :
      result.readable ? '已读取文字，请核对文档内容。' : '已保存原件。请补录关键信息，以便后续查询。')
  }

  const [search,setSearch]=useState('')
  const term=search.trim().toLowerCase()
  const visible = items.filter(p => (filter==='all' || p.state===filter)
    && [p.title,p.name,p.category,p.insurer,p.note].some(value=>value?.toLowerCase().includes(term)))
  const needsNote = preview?.count === 0 && !editing?.note.trim()
  const notices = <div aria-live="polite">{failure && <Alert type="error" showIcon message={failure}/>}
    {notice && <Alert type="info" showIcon message={notice}/>}</div>

  const actions = editing && <div className={styles.actions}><Button disabled={busy} onClick={()=>leave(()=>{edit(undefined);info('');fail('')})}>返回档案</Button>
      <Button type="primary" loading={busy} disabled={!editing.title.trim() || needsNote} onClick={()=>void run(async()=>{
        if(editing.effective_on && editing.expires_on && editing.effective_on>editing.expires_on) throw Error('到期日期不能早于生效日期')
        const confirmed=await (async()=>{
          let id=editing.id
          if(!id && pendingFile){
            const imported=await request<{id:string;duplicate:boolean}>('?name='+encodeURIComponent(pendingFile.file.name),'POST',pendingFile.file)
            id=imported.id
            if(imported.duplicate){const existing=(await refresh()).find(p=>p.id===id);if(existing){review(existing);info('该原件已存在，请核对已有记录后再修改。');return false}}
            edit({...editing,id})
          }
          await request('/'+id+'/confirm','POST',JSON.stringify({visibility:editing.visibility||"private",title:editing.title,note:editing.note,category:editing.category||'其他',effective_on:editing.effective_on||null,expires_on:editing.expires_on||null,insurer:editing.insurer||null}))
          return true
        })()
        if(!confirmed)return
        await refresh();onSaved?.(editing.title); edit(undefined);setFilter('confirmed');info('已确认。今后描述相关经历时，小磊可以查阅这份档案。')
      })}>{editing.state==='confirmed'?'保存修改':'确认纳入匹配'}</Button></div>
  return <>
    {holder}
    {editing ? <section key={editing.id} className={styles.sheet}>
      <button className={styles.back} onClick={()=>leave(()=>{edit(undefined);fail('');info('')})}><ArrowLeftOutlined/> 个人档案</button>
      <h2>核对文档</h2>
      {editing.id && <a className={styles.source} href={base+'/'+editing.id+'/view'} target="_blank" rel="noreferrer"><FileTextOutlined/>在线查看 · {editing.name}</a>}
      {notices}
      <label>文档名称<Input value={editing.title} maxLength={200} onChange={e=>edit({...editing,title:e.target.value})}/></label>
      <label>问答可见范围<select value={editing.visibility || 'private'} onChange={e=>edit({...editing,visibility:e.target.value as 'private'|'public'})}><option value="private">私密 · 仅本人问答</option><option value="public">公开 · 可用于访客问答</option></select></label>
      <label>档案分类<select value={editing.category||'其他'} onChange={e=>edit({...editing,category:e.target.value})}>{['保险','合同','证书','其他'].map(x=><option key={x}>{x}</option>)}</select></label>
      <div className={styles.dates}>{(['effective_on','expires_on'] as const).map((field,i)=><label key={field}>{i?'到期日期':'生效日期'}<input type="date" min={i?editing.effective_on:undefined} value={editing[field]||''} onChange={e=>edit({...editing,[field]:e.target.value})}/></label>)}</div>
      {editing.category==='保险'&&<label>保险人（承保机构）<Input maxLength={200} value={editing.insurer||''} onChange={e=>edit({...editing,insurer:e.target.value})}/></label>}
      {editing.id && <section className={styles.excerpts}><h3>原件摘录</h3>
        {preview?.count===0 && /\.pdf$/i.test(editing.name) && <Button loading={busy} onClick={()=>void run(async()=>{
          const data=await request<Preview>('/'+editing.id+'/reindex','POST')
          setPreview(data);info('原件文字已重新识别，可核对页码和摘录。')
        })}>重新识别扫描页</Button>}
        {preview ? preview.sample.length ? preview.sample.map(([loc,text],i)=><blockquote key={i}><small>{loc}</small>{text}</blockquote>)
          : <p>未提取到文字。请对照原件，在下方填写需要用于咨询的关键信息。</p> : failure ? <p>请以下载的原件为准。</p> : <Spin size="small"/>}</section>}
      <label>补充内容<Input.TextArea rows={4} maxLength={20000} value={editing.note} placeholder="例如：毕业院校、合同生效时间或附加险条款。"
        onChange={e=>edit({...editing,note:e.target.value})}/></label>
      <p className={styles.privacy}><LockOutlined/> {editing.visibility==='public'?'保存后，访客可通过问答获得这份档案的相关原文摘录和补充内容。':'仅本人可通过问答检索这份档案。'}</p>
    </section> : <section className={styles.sheet}>
      <h2>个人档案</h2>
      <p className={styles.intro}>保存证书、合同、保单等个人文档。核对后，小磊可以结合档案回答你的问题。</p>
      <Upload.Dragger accept={formats} disabled={busy || loading} showUploadList={false} beforeUpload={file=>{void run(()=>upload(file));return false}}>
        {busy?<Spin/>:<CloudUploadOutlined className={styles.uploadIcon}/>}
        <strong>{busy?'正在处理原件…':'上传文档'}</strong><span>点击选择或拖入文件</span>
      </Upload.Dragger>
      <details className={styles.help}><summary>支持的格式与隐私说明</summary>
        <p>PDF、Word、Excel、PowerPoint、OpenDocument、TXT、Markdown、CSV 和 TSV。证件照片（JPG、PNG、WebP、HEIC）、可保存并手动补录。扫描 PDF 会尝试逐页识别，旧版 DOC/PPT 和 RTF 支持手动补录。</p>
        <p>原件仅本人可访问。确认后，相关摘录可供聊天模型分析。</p></details>
      {notices}
      <Input type="search" allowClear value={search} onChange={e=>setSearch(e.target.value)}
        aria-label="搜索个人档案" placeholder="搜索档案名称、分类、保险人或备注"/>
      <div className={styles.filters} aria-label="筛选档案状态">{filters.map(([key,label])=><button key={key} aria-pressed={filter===key}
        onClick={()=>setFilter(key)}>{label} <small>{key==='all'?items.length:items.filter(p=>p.state===key).length}</small></button>)}</div>
      {loading ? <Spin/> : visible.length ? <ul className={styles.list}>{visible.map(p=><li key={p.id}>
        <button className={styles.record} onClick={()=>review(p)}><FileTextOutlined/><span><strong>{p.title}</strong><small>{p.category||'未分类'} · {p.name}</small><small>更新 {p.updated_at?.slice(0,10)||'日期未知'} · {p.expires_on ? p.expires_on+' 到期':'未设到期日'}{p.validity==='已过期'||p.validity==='未生效'?' · '+p.validity:''}</small></span>
          <em>{p.state==='confirmed'?'已确认':'待核对'} · {p.visibility==='public'?'公开':'私密'}</em></button>
        <div className={styles.rowActions}>{p.state==='confirmed' && <Button type="primary" size="small" onClick={()=>onSelect({id:p.id,title:p.title})}>带入聊天</Button>}<a href={base+'/'+p.id+'/view'} target="_blank" rel="noreferrer">在线查看</a><a href={base+'/'+p.id+'/original'} download><DownloadOutlined/> 下载原件</a>
          <Popconfirm title="删除这份原件和档案索引？" okText="删除" cancelText="保留" onConfirm={()=>run(async()=>{
            await request('/'+p.id,'DELETE');await refresh();info('已删除原件和索引。')
          })}><Button type="text" disabled={busy}>删除</Button></Popconfirm></div>
      </li>)}</ul> : !failure && <p className={styles.empty}>{term?'没有找到匹配的个人档案。':items.length?'该状态下暂无文档。':'还没有个人档案，上传文档后即可核对。'}</p>}
    </section>}
    {actions}
  </>
}
