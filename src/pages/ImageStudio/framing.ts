export type Dimensions = { width: number; height: number }
export type Framing = 'ratio' | 'original' | 'manual'

export function originalFrame(dimensions: Dimensions | undefined, mode: Framing, area: string) {
  if (!dimensions) return { error: '需要先读取主图尺寸。也可以切换到自定义画幅。' }
  const { width, height } = dimensions
  const pixels = width * height
  if (width > height * 3 || height > width * 3) {
    return { error: '主图比例超出 H3 的 1:3 至 3:1 范围，请裁剪原图或选择自定义画幅。' }
  }
  if (mode === 'original') {
    if (pixels < 655360 || pixels > 20000000) return { error: '原始像素超出 H3 的输出范围。请选择保持比例或自定义画幅。' }
    return { size: width + 'x' + height }
  }
  // 用最简整数比的倍数构造请求尺寸，任意照片比例也不会被四舍五入成 1:1。
  let a = width, b = height
  while (b) [a, b] = [b, a % b]
  const x = width / a, y = height / a
  const min = Math.ceil(Math.sqrt(655360 / (x * y)))
  const max = Math.floor(Math.sqrt(20000000 / (x * y)))
  if (min > max) return { error: '该比例无法精确匹配支持的像素范围，请选择自定义画幅。' }
  const edge = parseInt(area, 10) * 1024
  const scale = Math.min(max, Math.max(min, Math.round(edge / Math.sqrt(x * y))))
  return { size: x * scale + 'x' + y * scale }
}
