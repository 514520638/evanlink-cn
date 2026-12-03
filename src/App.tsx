import React, { useEffect, useMemo } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider, theme } from 'antd'
import { Provider } from 'react-redux'
import { store } from './store'
import { AppRouter } from './router'
import { useTheme } from './hooks/useTheme'
import zhCN from 'antd/locale/zh_CN'
import enUS from 'antd/locale/en_US'
import { useLanguage } from './hooks/useLanguage'
import './locales'
import './styles/global.css'

const AppContent: React.FC = () => {
  const { theme: currentTheme } = useTheme()
  const { language } = useLanguage()

  const antdLocale = language === 'zh' ? zhCN : enUS

  const darkThemeConfig = useMemo(() => ({
    algorithm: currentTheme === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: '#1890ff',
      borderRadius: 8,
      colorBgContainer: currentTheme === 'dark' ? '#141414' : '#ffffff',
      colorBgElevated: currentTheme === 'dark' ? '#1f1f1f' : '#ffffff',
      colorText: currentTheme === 'dark' ? '#ffffff' : '#000000',
      colorTextSecondary: currentTheme === 'dark' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.65)',
      colorBorder: currentTheme === 'dark' ? '#303030' : '#d9d9d9',
    },
  }), [currentTheme])

  useEffect(() => {
    // 静态 message/notification/Modal 使用独立渲染根，也要同步主题。
    ConfigProvider.config({ holderRender: children => <ConfigProvider theme={darkThemeConfig} locale={antdLocale}>{children}</ConfigProvider> })
  }, [darkThemeConfig, antdLocale])

  return (
    <ConfigProvider theme={darkThemeConfig} locale={antdLocale}>
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </ConfigProvider>
  )
}

const App: React.FC = () => {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  )
}

export default App
