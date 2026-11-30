import { useRef, useState, type FormEvent } from 'react'
import { rotatePixels } from './rotation'
import earthrise from './assets/earthrise.jpg'
import { originalFrame, type Dimensions, type Framing } from './framing'
import { PictureOutlined, SlidersOutlined, CloudUploadOutlined, ThunderboltOutlined, RotateLeftOutlined, RotateRightOutlined } from '@ant-design/icons'
import './studio.css'

type Frame = {original?:Frame; turns?:number; url?:string; b64_json?:string; size?:string; revised_prompt?:string; output_format?:string; error?:{message:string}}
type RefImage = {image_url:string; name:string; original?:RefImage; turns?:number; dimensions?:Dimensions}
const recipes = [
  ['光学玻璃','透明光学玻璃折射出钴蓝与琥珀色的光，极近距离产品摄影，深蓝背景，侧逆光，细腻胶片颗粒。'],
  ['电影剧照','雨后北京街头的蓝调时刻，一辆自行车靠在胡同墙边，35mm 电影镜头，温暖的窗光，无文字。'],
  ['封面海报','为独立电子音乐专辑创作封面，银色金属雕塑在钴蓝空间中悬浮，强烈留白，无文字。'],
]
function readFile(file:File): Promise<string> {
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('读取图片失败'));reader.readAsDataURL(file)})
}
export function ImageStudio(){
  const [edit,mode]=useState(false),[prompt,describe]=useState(''),[model,selectModel]=useState('MiniMax-H3-Image')
  const [custom,setCustom]=useState(false),[size,setSize]=useState('1536x1024'),[ratio,setRatio]=useState('1:1'),[area,setArea]=useState('1K')
  const [format,setFormat]=useState('jpeg'),[quality,setQuality]=useState(95),[count,setCount]=useState(1)
  const [enhance,setEnhance]=useState(true),[watermark,setWatermark]=useState(false),[stream,setStream]=useState(false),[delivery,setDelivery]=useState('url')
  const [refs,setRefs]=useState<RefImage[]>([]),[address,setAddress]=useState('')
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[frames,setFrames]=useState<Frame[]>([]),[index,select]=useState(0)
  const [framing,setFraming]=useState<Framing>('ratio')
  const [resultOriginal,setResultOriginal]=useState<RefImage>()
  const [compare,setCompare]=useState(false)
  const primary=refs[0]
  const matched=edit && framing!=='manual' ? originalFrame(primary?.dimensions,framing,area) : undefined
  const lock=useRef(false)
  const picker=useRef<HTMLInputElement>(null)
  function rememberDimensions(url:string, img:HTMLImageElement){
    const width=img.naturalWidth, height=img.naturalHeight
    if(width && height)setRefs(list=>list.map(ref=>ref.image_url===url?{...ref,dimensions:{width,height}}:ref))
  }
  async function upload(files:File[]){
    try{
      if(files.length+refs.length>16)throw Error('最多可使用 16 张参考图')
      if(files.reduce((n,f)=>n+f.size,0)*1.34+refs.reduce((n,r)=>n+r.image_url.length,0)>11.8*1024*1024)throw Error('参考图总量较大，请缩小图片或使用 HTTPS 图片地址')
      const added=await Promise.all(files.map(async f=>({image_url:await readFile(f),name:f.name})))
      setRefs(r=>[...r,...added]);setError('')
    }catch(e){setError((e as Error).message)}
  }
  function addUrl(){
    if(refs.length>=16||! /^(https:\/\/|mm_file:\/\/)\S+$/.test(address.trim())){setError('请填写 HTTPS 图片地址或 mm_file 文件引用，最多 16 张');return}
    setRefs([...refs,{image_url:address.trim(),name:address.trim()}]);setAddress('');setError('')
  }
  async function generate(e:FormEvent){
    e.preventDefault();if(lock.current)return
    if(!prompt.trim() || (edit&&!refs.length)){setError('请填写描述，编辑模式还需要至少一张参考图');return}
    if(matched?.error){setError(matched.error);return}
    if(!custom&&!edit&&!enhance&&ratio==='auto'){setError('关闭提示词增强后，请指定比例');return}
    lock.current=true;setBusy(true);setError('')
    const apply=(items:Frame[])=>{
      const valid=items.filter(f=>f.b64_json||f.url?.startsWith('https://')).map(f=>({...f,output_format:f.output_format||format}))
      if(valid.length){setFrames(valid);setResultOriginal(edit?primary:undefined);setCompare(false)}
      const failures=items.filter(f=>f.error)
      if(failures.length)setError('部分图片生成失败，请核对输入和用量')
      return valid.length
    }
    try{
      const body={model,prompt:prompt.trim(),n:count,...(matched?.size?{size:matched.size}:custom?{size}:{aspect_ratio:ratio,area}),output_format:format,
        response_format:delivery,stream,aigc_watermark:watermark,...(format==='png'?{}:{output_compression:quality}),
        ...(edit?{images:refs.map(({image_url})=>({image_url}))}:{disable_prompt_enhanced:!enhance})}
      const response=await fetch('/api/image-studio',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Request':'1'},body:JSON.stringify(body)})
      if(!response.ok){const d=await response.json().catch(()=>({}));throw Error(d.message||'生成失败，请核对服务配置或参考图大小')}
      select(0)
      if(!stream){const data=await response.json();if(!apply(data.data??[]))throw Error('未收到可显示的图片');return}
      if(!response.body)throw Error('浏览器不支持流式响应')
      const reader=response.body.getReader(),decoder=new TextDecoder(),results:Frame[]=[]
      let pending='',completed=false
      function event(line:string){
        if(!line.startsWith('data:'))return
        const d=JSON.parse(line.slice(5))
        if(d.type?.endsWith('.partial_succeeded')){results.push(d);apply(results)}
        else if(d.type?.endsWith('.partial_failed'))setError('部分图片生成失败')
        else if(d.type?.endsWith('.completed'))completed=true
        else if(d.type?.endsWith('.error'))throw Error('供应商未能完成生成，请核对额度和提示词')
      }
      while(true){
        const chunk=await reader.read();pending+=decoder.decode(chunk.value,{stream:!chunk.done})
        const lines=pending.split('\n');pending=lines.pop()||'';lines.forEach(event)
        if(chunk.done){event(pending);break}
      }
      if(!completed||!results.length)throw Error('未收到完整的生成回执，请核对用量后再试')
    }catch(e){setError((e as Error).message)}finally{lock.current=false;setBusy(false)}
  }
  const frame=frames[index],src=frame?.url||(frame?.b64_json?'data:image/'+(frame.output_format||format)+';base64,'+frame.b64_json:'')
  const [rotating,setRotating]=useState(false)
  const disabled=busy||rotating
  async function rotate(direction: number){
    if(lock.current || compare || (!src && !primary?.dimensions))return
    lock.current=true
    setRotating(true)
    setError('')
    try {
      if(src && frame){
        const original=frame.original || frame
        const turns=((frame.turns||0)+direction+4)%4
        let next=original
        if(turns){
          const source=original.url || 'data:image/'+original.output_format+';base64,'+original.b64_json
          const result=await rotatePixels(source, turns, original.output_format||'png')
          next={...original, original, turns, url:undefined, b64_json:result.url.split(',')[1],
            output_format:result.url.slice(11,result.url.indexOf(';')),
            size:result.dimensions.width+'x'+result.dimensions.height}
        }
        setFrames(list=>list.map((item,i)=>i===index?next:item))
      } else if(primary){
        const original=primary.original || primary
        const turns=((primary.turns||0)+direction+4)%4
        let next=original
        if(turns){
          const mime=original.image_url.match(/^data:image\/(jpeg|webp);/)?.[1]||'png'
          const result=await rotatePixels(original.image_url, turns, mime)
          if(result.url.length+refs.slice(1).reduce((sum,r)=>sum+r.image_url.length,0)>11.8*1024*1024)
            throw Error('旋转后图片超过上传限制，请缩小后重试。')
          next={...original,original,turns,image_url:result.url,dimensions:result.dimensions}
        }
        setRefs(list=>[next,...list.slice(1)])
      }
    }catch(e){
      setError(e instanceof Error && e.message.includes('限制')?e.message:'无法旋转这张图片。外链可能限制读取，请下载并重新上传，或使用内嵌图片结果。')
    }finally{lock.current=false;setRotating(false)}
  }
  return <main className="h3-studio">
    <header className="h3-head"><h1>影像工作室</h1><div className="h3-tabs">{['文字生图','参考图编辑'].map((x,i)=><button disabled={disabled} type="button" key={x} aria-pressed={edit===!!i} onClick={()=>{if(edit===!!i)return;mode(!!i);setFrames([]);select(0);setCompare(false);setError('')}}>{i?<SlidersOutlined/>:<PictureOutlined/>} {x}</button>)}</div></header>
    <div className="h3-layout"><section className="h3-work" aria-label="图片预览">
      <div className={'h3-stage'+(busy?' working':'')} aria-busy={busy}
        onDragOver={e=>{if(edit)e.preventDefault()}} onDrop={e=>{e.preventDefault();if(edit&&!disabled)void upload(Array.from(e.dataTransfer.files))}}>
        {src ? <img src={compare&&resultOriginal?resultOriginal.image_url:src} alt={compare?'编辑前的主图':'生成结果'}/>
        :edit&&primary ? (primary.dimensions?<img src={primary.image_url} alt="编辑主图"/>:<span className="h3-note">此参考图暂无预览</span>)
        :edit ? <button className="h3-drop" type="button" disabled={disabled} onClick={()=>picker.current?.click()}><CloudUploadOutlined/><strong>添加待编辑的图片</strong><span>点击选择，或将图片拖到这里</span></button>
        :<><img className="h3-sample" src={earthrise} alt="示例摄影：月球地平线上的地球"/><span className="h3-credit">示例摄影 · NASA / Apollo 8</span></>}
        {busy&&<div className="h3-progress" role="status">正在生成…</div>}</div>
      <div className="h3-caption"><strong>{src?'生成结果':edit?'主图预览':'画布预览'}</strong>
      {src&&resultOriginal?.dimensions&&<button type="button" aria-pressed={compare} onClick={()=>setCompare(!compare)}>{compare?'查看结果':'对比原图'}</button>}
      {(src || (edit&&primary?.dimensions))&&!compare&&<div className="h3-turns" role="group" aria-label="旋转当前图片">
        <button type="button" disabled={disabled} title="向左旋转 90°" aria-label="向左旋转 90°" onClick={()=>void rotate(-1)}><RotateLeftOutlined/></button>
        <button type="button" disabled={disabled} title="向右旋转 90°" aria-label="向右旋转 90°" onClick={()=>void rotate(1)}><RotateRightOutlined/></button>
      </div>}
      <span>{src?frame.size:edit&&primary?.dimensions?primary.dimensions.width+' × '+primary.dimensions.height:''}</span>
      {src&&<a href={src} target="_blank" rel="noreferrer" download={frame.b64_json?'studio-image.'+frame.output_format:undefined}>{frame.b64_json?'下载原图':'打开原图 ↗'}</a>}</div>
      {frames.length>1&&<div className="h3-strip">{frames.map((_,i)=><button key={i} aria-pressed={index===i} onClick={()=>select(i)}>第 {i+1} 张</button>)}</div>}
      {frame?.revised_prompt&&<details><summary>查看模型增强后的描述</summary><p>{frame.revised_prompt}</p></details>}
    </section><form onSubmit={generate}><fieldset disabled={disabled}><legend>{edit?'修图设置':'创作设置'}</legend>
      {edit&&<div className="h3-refs">
        <input ref={picker} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={e=>{void upload(Array.from(e.target.files||[]));e.target.value=''}}/>
        <div className="h3-refhead"><strong>参考图 · {refs.length}/16</strong><button type="button" onClick={()=>picker.current?.click()}>＋ 添加图片</button></div>
        {refs.length>0&&<div className="h3-thumbs">{refs.map((r,i)=><div key={r.image_url+i}>
          {!r.image_url.startsWith('mm_file:')&&<img alt={r.name} referrerPolicy="no-referrer" src={r.image_url} onLoad={e=>rememberDimensions(r.image_url,e.currentTarget)}/>}
          <small>{i===0?'主图':'图 '+(i+1)}</small><button type="button" aria-label={'移除 '+r.name} onClick={()=>setRefs(refs.filter((_,j)=>i!==j))}>×</button></div>)}</div>}
        <details><summary>通过链接引用</summary><div className="h3-url"><input aria-label="参考图网址" placeholder="HTTPS 或 mm_file 地址" value={address} onChange={e=>setAddress(e.target.value)}/><button type="button" onClick={addUrl}>添加</button></div></details></div>}
      <label>{edit?'编辑要求':'画面描述'}<textarea rows={5} required value={prompt} maxLength={32000} placeholder={edit?'描述要改变的内容，以及需要保留的细节…':'主体、光线、构图，你想看见什么？'} onChange={e=>describe(e.target.value)}/></label>
      {!edit&&<div className="h3-recipes">{recipes.map(([name,text])=><button type="button" key={name} onClick={()=>describe(text)}>{name}</button>)}</div>}
      <label>模型<select value={model} onChange={e=>selectModel(e.target.value)}><option>MiniMax-H3-Image</option><option>MiniMax-H3-Image-Highspeed</option></select></label>
      {edit&&<label>输出画幅<select value={framing} onChange={e=>setFraming(e.target.value as Framing)}><option value="ratio">保持主图比例</option><option value="original">保持原始像素尺寸</option><option value="manual">自定义画幅</option></select></label>}
      {matched ? <>{framing==='ratio'&&<label>目标分辨率<select value={area} onChange={e=>setArea(e.target.value)}>{['1K','2K','4K'].map(x=><option key={x}>{x}</option>)}</select></label>}
        {primary&&<p className="h3-sizing">{matched.error||'预计输出 '+matched.size?.replace('x',' × ')+' px'}</p>}</> : <><label className="h3-check"><input type="checkbox" checked={custom} onChange={e=>setCustom(e.target.checked)}/>自定义像素尺寸</label>
      {custom?<label>宽 × 高<input required pattern="[0-9]+x[0-9]+" value={size} onChange={e=>setSize(e.target.value)}/></label>:<div className="h3-pair"><label>画面比例<input value={ratio} required list="h3-ratios" onChange={e=>setRatio(e.target.value)}/><datalist id="h3-ratios">{['auto','1:1','16:9','9:16','4:3','3:4','21:9'].map(r=><option key={r}>{r}</option>)}</datalist></label>
      <label>分辨率<select value={area} onChange={e=>setArea(e.target.value)}>{['1K','2K','4K'].map(x=><option key={x}>{x}</option>)}</select></label></div>}</>}
      <details><summary>输出与高级设置</summary><div className="h3-pair"><label>张数<input type="number" min={1} max={10} required value={count} onChange={e=>setCount(+e.target.value)}/></label><label>文件格式<select value={format} onChange={e=>setFormat(e.target.value)}>{['jpeg','png','webp'].map(x=><option key={x}>{x}</option>)}</select></label></div>
      {format!=='png'&&<label>压缩质量 · {quality}<input type="range" min="0" max="100" value={quality} onChange={e=>setQuality(+e.target.value)}/></label>}
      <label>结果形式<select value={delivery} onChange={e=>{setDelivery(e.target.value);if(e.target.value!=='url')setStream(false)}}><option value="url">临时原图链接（24 小时）</option><option value="b64_json">内嵌图片，可直接下载</option></select></label>
      {delivery==='url'&&<label className="h3-check"><input type="checkbox" checked={stream} onChange={e=>setStream(e.target.checked)}/>逐张显示结果</label>}
      {!edit&&<label className="h3-check"><input type="checkbox" checked={enhance} onChange={e=>setEnhance(e.target.checked)}/>增强提示词</label>}
      <label className="h3-check"><input type="checkbox" checked={watermark} onChange={e=>setWatermark(e.target.checked)}/>显示 AIGC 水印</label></details>
      {error&&<p role="alert">{error}</p>}
      <button className="h3-submit" type="submit" disabled={busy||!!matched?.error||!prompt.trim()}>{busy?'正在生成…':edit?'生成编辑结果':'生成图片'}<ThunderboltOutlined/></button>
    </fieldset></form></div>
  </main>
}
