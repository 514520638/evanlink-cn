import { useNavigate } from 'react-router-dom'

/** 点击时读取宽度，横竖屏切换后也使用当前布局。 */
export function useChatEntry(openDrawer: () => void) {
  const navigate = useNavigate()
  return () => {
    if (window.matchMedia('(max-width: 768px)').matches) {
      navigate('/chat')
    } else {
      openDrawer()
    }
  }
}
