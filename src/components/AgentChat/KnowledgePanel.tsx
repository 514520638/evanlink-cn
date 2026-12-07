import archiveStyles from './PolicyPanel.module.css'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Alert, Button, Empty, Form, Input, Popconfirm, Select, Space, Spin, Tag, Typography } from 'antd'
import { agentApi, AgentApiError, type ProfileEntry, type ProfileInput } from '../../api/agent'

/** 本人资料编辑入口：复用 Agent Cookie，每次请求由后端重新验证权限。 */
export default function KnowledgePanel({ onExpired, onState }: {onState:(dirty:boolean,busy:boolean)=>void; onExpired: () => void }) {
  const [items, setItems] = useState<ProfileEntry[]>([])
  const [scope,setScope] = useState<'all' | ProfileInput['visibility']>('all')
  const [offset, setOffset] = useState(0)
  const [input,setInput] = useState('')
  const [query,setQuery] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const savedTop = useRef<number | null>(null)
  const requestNumber = useRef(0)
  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      if(input.trim()!==query){setOffset(0);setQuery(input.trim())}
    },250)
    return ()=>window.clearTimeout(timer)
  },[input,query])
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const busy = loading || saving
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<ProfileEntry | 'new' | null>(null)
  const [dirty, setDirty] = useState(false)
  const [form] = Form.useForm<ProfileInput>()
  const fail = useCallback((e: unknown) => {
    if (e instanceof AgentApiError && (e.status === 401 || e.status === 403)) { onExpired(); return }
    setError(e instanceof Error ? e.message : '操作失败，请重试。')
  }, [onExpired])
  const load = useCallback(async () => {
    const sequence=++requestNumber.current
    setLoading(true); setError('')
    try {
      const data=await agentApi.profiles(offset,scope==='all'?undefined:scope,query)
      if(sequence!==requestNumber.current)return
      if(offset && !data.items.length){setOffset(Math.max(0,offset-20));return}
      setItems(data.items);setMore(data.has_more)
    } catch(e){if(sequence===requestNumber.current)fail(e)}
    finally {if(sequence===requestNumber.current)setLoading(false)}
  }, [offset, scope, query, fail])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(()=>onState(dirty,saving),[dirty,saving,onState])
  const leave = () => { if (!dirty || window.confirm('有未保存的修改，确定放弃吗？')) { if (editing) { setEditing(null); setDirty(false) } } }
  const edit = (entry: ProfileEntry | 'new') => {
    savedTop.current=panel.current?.closest('.ant-drawer-body')?.scrollTop ?? 0
    setEditing(entry); setDirty(false); setError(''); setNotice('')
    form.setFieldsValue(entry === 'new' ? { content: '', category: '基本资料', visibility: 'public', status: 'published' } : entry)
  }
  useLayoutEffect(()=>{
    const body=panel.current?.closest('.ant-drawer-body')
    if(!body || !panel.current?.getClientRects().length)return
    if(editing){body.scrollTop=0;return}
    if(savedTop.current!==null && !loading && !saving){
      body.scrollTop=savedTop.current
      savedTop.current=null
    }
  },[editing,loading,saving])
  const save = async (value: ProfileInput) => {
    setSaving(true); setError('')
    try {
      await agentApi.saveProfile(value, editing && editing !== 'new' ? editing.id : undefined)
      setEditing(null); setDirty(false); setNotice('资料已保存。公开且已发布的内容可供访客查询。')
      await load()
    } catch (e) { fail(e) } finally { setSaving(false) }
  }
  const remove = async (id: string) => {
    setSaving(true); setError('')
    try { await agentApi.deleteProfile(id); setNotice('资料已删除。'); await load() }
    catch (e) { fail(e) } finally { setSaving(false) }
  }
  return <div ref={panel} className={archiveStyles.sheet}>
    <div className={archiveStyles.sectionHeading}><h2>{editing ? editing==='new'?'新增资料':'编辑资料' : '知识条目'}</h2>
      {!editing && <Space><Button type="primary" onClick={()=>edit('new')} disabled={busy}>新增资料</Button><Button onClick={()=>void load()} disabled={busy}>刷新</Button></Space>}</div>
    {!editing && <p className={archiveStyles.intro}>只有公开且已发布的条目会用于访客回答。</p>}
      {error && <Alert type="error" showIcon message={error} action={<Button onClick={() => void load()} disabled={busy}>重试加载</Button>} />}
      {notice && <Alert type="success" showIcon message={notice} />}
      {editing ? <Form form={form} layout="vertical" onFinish={save} onValuesChange={() => setDirty(true)} disabled={busy}>
        <Form.Item name="category" label="分类" rules={[{ required: true, whitespace: true, message: '请填写分类' }]}><Input maxLength={100} placeholder="例如：工作经历、项目、教育经历" /></Form.Item>
        <Form.Item name="content" label="资料原文" rules={[{ required: true, whitespace: true, message: '请填写资料内容' }]}><Input.TextArea autoSize={{ minRows: 8, maxRows: 18 }} maxLength={20000} showCount placeholder="写下准确、完整的事实。一条资料聚焦一个主题。" /></Form.Item>
        <Form.Item name="visibility" label="公开范围"><Select options={[{ value: 'public', label: '公开' }, { value: 'private', label: '仅本人' }]} /></Form.Item>
        <Form.Item name="status" label="发布状态"><Select options={[{ value: 'published', label: '已发布' }, { value: 'draft', label: '草稿' }, { value: 'archived', label: '已归档' }]} /></Form.Item>
        <Space><Button type="primary" htmlType="submit" loading={busy}>确认保存</Button><Button onClick={leave} disabled={busy}>返回列表</Button></Space>
      </Form> : <>

        <Input allowClear type="search" aria-label="搜索知识条目" placeholder="搜索资料正文或分类" maxLength={200}
          value={input} onChange={e=>setInput(e.target.value)}/>
        <div className={archiveStyles.filters} role="group" aria-label="按公开范围筛选">
          {([['all','全部'],['public','公开'],['private','仅本人']] as const).map(([key,label])=>
            <button type="button" key={key} aria-pressed={scope===key} disabled={busy} onClick={()=>{
              if(scope!==key){setItems([]);setMore(false);setOffset(0);setScope(key)}
            }}>{label}</button>)}
        </div>
        <Spin spinning={busy}>
          {!items.length ? <Empty description={query?'没有找到匹配的知识条目':scope==='all'?'暂无资料，可以新增你的第一条介绍':scope==='public'?'暂无公开条目':'暂无仅本人可见的条目'} /> : items.map(entry => <section key={entry.id} className={archiveStyles.entry}>
            <Space wrap><Typography.Text strong>{entry.category}</Typography.Text><Tag>{entry.visibility === 'public' ? '公开' : '仅本人'}</Tag><Tag>{({ published: '已发布', draft: '草稿', archived: '已归档' })[entry.status]}</Tag></Space>
            <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 12 }} ellipsis={{ rows: 5, expandable: true, symbol: '展开原文' }}>{entry.content}</Typography.Paragraph>
            <div className={archiveStyles.entryFoot}><Typography.Text type="secondary">更新于 {new Date(entry.updated_at).toLocaleString()} · {({ manual: '手动录入', conversation: '对话录入', import: '导入' })[entry.source]}</Typography.Text>
            <Space wrap><Button type="text" size="small" onClick={() => edit(entry)} disabled={busy}>编辑 / 归档</Button><Popconfirm title="永久删除这条资料？" description="删除后无法恢复；如需保留，请编辑并设为归档。" okText="删除" cancelText="取消" onConfirm={() => remove(entry.id)}><Button type="text" size="small" danger disabled={busy}>删除</Button></Popconfirm></Space></div>
          </section>)}
        </Spin>
        {(offset>0 || more) && <Space><Button disabled={busy || offset === 0} onClick={() => setOffset(Math.max(0, offset - 20))}>上一页</Button><Typography.Text>第 {offset / 20 + 1} 页</Typography.Text><Button disabled={busy || !more} onClick={() => setOffset(offset + 20)}>下一页</Button></Space>}
      </>}
  </div>
}
