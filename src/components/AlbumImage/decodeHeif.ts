export function decodeInWorker(blob: Blob, signal: AbortSignal): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Cancelled', 'AbortError')); return }
    const worker = new Worker(new URL('./heic.worker.ts', import.meta.url), { type: 'module' })
    const finish = (error?: Error, result?: Blob) => {
      clearTimeout(timer); signal.removeEventListener('abort', abort); worker.terminate()
      if (error) reject(error); else if (result) resolve(result)
    }
    const abort = () => finish(new DOMException('Cancelled', 'AbortError'))
    const timer = window.setTimeout(() => finish(new Error('照片解析超时，请稍后重试')), 60000)
    signal.addEventListener('abort', abort, { once: true })
    worker.onmessage = event => event.data.jpeg instanceof Blob ? finish(undefined, event.data.jpeg) : finish(new Error(event.data.error || '照片解析失败'))
    worker.onerror = () => finish(new Error('照片解析失败，请重试或转换为 JPG'))
    worker.postMessage(blob)
  })
}
