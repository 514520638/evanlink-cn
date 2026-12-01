import { decodeInWorker } from '../../components/AlbumImage/decodeHeif'

const fileData = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(Error('无法读取参考图'))
  reader.readAsDataURL(blob)
})

export async function prepareReference(file: File, remaining: number) {
  if (file.size > 64 * 1024 * 1024) throw Error('单张参考图不能超过 64 MiB')
  const head = new Uint8Array(await file.slice(0, 48).arrayBuffer())
  const header = String.fromCharCode(...head)
  const heif = /\.(heic|heif)$/i.test(file.name) || /^image\/hei[cf]/i.test(file.type)
    || (header.slice(4, 8) === 'ftyp' && /heic|heix|hevc|hevx/.test(header.slice(8)))
  let blob: Blob = heif ? await decodeInWorker(file, new AbortController().signal) : file
  const jpeg = head[0] === 255 && head[1] === 216 && head[2] === 255
  const png = head[0] === 137 && header.slice(1, 4) === 'PNG'
  const webp = header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP'
  const mime = heif || jpeg ? 'image/jpeg' : png ? 'image/png' : webp ? 'image/webp' : ''
  if (mime && mime !== blob.type) blob = blob.slice(0, blob.size, mime)
  const objectUrl = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = objectUrl
    await image.decode().catch(() => { throw Error('浏览器无法解码这张图片，请导出为 JPG 或 PNG 后重试') })
    const width = image.naturalWidth, height = image.naturalHeight
    if (Math.min(width,height)<128 || Math.max(width,height)>8192 || Math.max(width,height)>4*Math.min(width,height))
      throw Error('参考图宽高须为 128–8192 像素，长短边之比不能超过 4:1')
    // 其他浏览器可读格式（含动图）取静态画面，再提交供应商支持的格式。
    if (!mime) {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw Error('当前浏览器无法转换图片')
      context.drawImage(image, 0, 0)
      blob = await new Promise<Blob>((resolve,reject) =>
        canvas.toBlob(value => value ? resolve(value) : reject(Error('图片转换失败')), 'image/webp', .95))
    }
    if (Math.ceil(blob.size / 3) * 4 + 64 > remaining) throw Error('参考图总量较大，请缩小图片后重试')
    return { image_url: await fileData(blob), name: file.name, dimensions: { width, height } }
  } finally { URL.revokeObjectURL(objectUrl) }
}
