// 用 CSS 绘制工作室的取景器和光圈，空状态不额外请求图片。
export function Aperture(){
  return <div className="h3-aperture" aria-hidden="true"><div className="h3-orbit">{Array.from({length:8},(_,i)=><i key={i} style={{transform:`rotate(${i*22.5}deg) rotateX(57deg)`}}/>)}</div></div>
}
