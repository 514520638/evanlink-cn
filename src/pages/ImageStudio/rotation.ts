// 每次从初始图片绘制，连续旋转不会反复压缩同一份 JPEG。
export async function rotatePixels(source: string, turns: number, format: string) {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.referrerPolicy = 'no-referrer'
  image.src = source
  await image.decode()
  const canvas = document.createElement('canvas')
  const swap = turns % 2 !== 0
  canvas.width = swap ? image.naturalHeight : image.naturalWidth
  canvas.height = swap ? image.naturalWidth : image.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('浏览器无法处理这张图片')
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate(turns * Math.PI / 2)
  ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)
  const mime = ['jpeg', 'webp'].includes(format) ? 'image/' + format : 'image/png'
  const url = canvas.toDataURL(mime, 0.96)
  if (!url.startsWith('data:image/')) throw Error('浏览器无法导出图片')
  return { url, dimensions: { width: canvas.width, height: canvas.height } }
}
