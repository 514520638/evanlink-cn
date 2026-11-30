import { useEffect, useRef, useState } from 'react'
import { message } from 'antd'
import { acquireImage, evictImage } from '../utils/imageRequests'

/** 所有微信入口先通过共享队列取图，再等浏览器解码成功后打开弹窗。 */
export function useWechatPreview(src?: string | null, isZh = true) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [image, setImage] = useState<string>()
  const active = useRef<ReturnType<typeof acquireImage> | null>(null)
  const objectUrl = useRef('')

  useEffect(() => {
    setOpen(false)
    setImage(undefined)
    setLoading(false)
    return () => {
      active.current?.release()
      active.current = null
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
      objectUrl.current = ''
    }
  }, [src])

  async function show() {
    if (active.current) return
    if (!src || image) { setOpen(true); return }
    setLoading(true)
    let lease: ReturnType<typeof acquireImage> | undefined
    let temporary = ''
    try {
      lease = acquireImage(src)
      active.current = lease
      const value = await lease.promise
      if (active.current !== lease) return
      const url = value instanceof Blob ? (temporary = URL.createObjectURL(value)) : value
      const preview = new Image()
      preview.src = url
      await preview.decode()
      if (active.current !== lease) return
      objectUrl.current = temporary
      temporary = ''
      setImage(url)
      setOpen(true)
    } catch {
      if (!lease || active.current === lease) {
        evictImage(src)
        message.error(isZh ? '微信二维码加载失败，请再次点击重试' : 'Could not load the QR code. Click WeChat to retry.')
      }
    } finally {
      if (temporary) URL.revokeObjectURL(temporary)
      lease?.release()
      if (!lease || active.current === lease) {
        active.current = null
        setLoading(false)
      }
    }
  }
  return { open, loading, image, show, close: () => setOpen(false) }
}
