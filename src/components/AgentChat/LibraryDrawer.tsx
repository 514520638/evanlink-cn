import { useCallback, useState } from 'react'
import { Drawer, Modal, Tabs } from 'antd'
import { BookOutlined, CloseOutlined, FolderOpenOutlined } from '@ant-design/icons'
import KnowledgePanel from './KnowledgePanel'
import { PolicyPanel } from './PolicyPanel'
import styles from './PolicyPanel.module.css'

type Props = {
  initialTab: 'knowledge'|'archives'
  pendingFile?: {file:File;message:string}
  onClose:()=>void
  onExpired:()=>void
  onSelect:(doc:{id:string; title:string})=>void
  onSaved:(title:string)=>void
}
export default function LibraryDrawer(props:Props){
  const [tab,setTab]=useState<string>(props.initialTab)
  const [knowledge,setKnowledge]=useState({dirty:false,busy:false})
  const [archives,setArchives]=useState({dirty:false,busy:false})
  const [modal,holder]=Modal.useModal()
  const knowledgeState=useCallback((dirty:boolean,busy:boolean)=>setKnowledge({dirty,busy}),[])
  const archiveState=useCallback((dirty:boolean,busy:boolean)=>setArchives({dirty,busy}),[])
  const busy=knowledge.busy||archives.busy
  function leave(next:()=>void){
    if(busy)return
    if(knowledge.dirty||archives.dirty)modal.confirm({title:'放弃尚未保存的修改？',okText:'放弃修改',cancelText:'继续编辑',onOk:next})
    else next()
  }
  return <Drawer open push={false} title={<div className={styles.libraryTitle}>
      <button type="button" aria-label="关闭知识库" title={busy?'操作完成后可关闭':'关闭知识库'} disabled={busy}
        onClick={()=>leave(props.onClose)}><CloseOutlined/></button>
      知识库管理
    </div>} width="min(680px,100vw)" rootClassName={styles.drawer}
    onClose={()=>leave(props.onClose)} closable={false} maskClosable={!busy} keyboard={!busy}>
    {holder}
    <Tabs activeKey={tab} onChange={setTab} className={styles.libraryTabs} items={[
      {key:'knowledge',label:<span><BookOutlined/> 知识条目</span>,children:<KnowledgePanel onExpired={props.onExpired} onState={knowledgeState}/>},
      {key:'archives',label:<span><FolderOpenOutlined/> 个人档案</span>,children:<PolicyPanel pendingFile={props.pendingFile}
        onState={archiveState} onSaved={props.onSaved} onSelect={doc=>leave(()=>props.onSelect(doc))}/>},
    ]}/>
  </Drawer>
}
