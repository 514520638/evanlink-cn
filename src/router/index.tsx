import { fetchUserInfo } from '../store/slices/userInfoSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import React, { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
const AgentChat = lazy(() => import('../components/AgentChat'))
import { Layout } from '../components/Layout'
const Home = lazy(() => import('../pages/Home').then(module => ({ default: module.Home })))
const Blog = lazy(() => import('../pages/Blog').then(module => ({ default: module.Blog })))
const ArticlePage = lazy(() => import('../pages/Article').then(module => ({ default: module.ArticlePage })))
const About = lazy(() => import('../pages/About').then(module => ({ default: module.About })))
const Editor = lazy(() => import('../pages/Editor').then(module => ({ default: module.Editor })))
const AdminProfile = lazy(() => import('../pages/AdminProfile').then(module => ({ default: module.AdminProfile })))
const ImageStudio = lazy(() => import('../pages/ImageStudio').then(module => ({ default: module.ImageStudio })))
const Album = lazy(() => import('../pages/Album').then(module => ({ default: module.Album })))

const LuckyDraw = lazy(() => import('../pages/Fer/LuckyDraw'))
const Gift = lazy(() => import('../pages/Fer/LuckyDraw/Gift'))
const AnnualReport = lazy(() => import('../pages/Fer/AnnualReport'))

// 模块级别的 flag，确保整个应用生命周期内只请求一次
let hasFetched = false

// 初始化组件：在应用启动时获取用户信息
const AppInitializer: React.FC = () => {
  const dispatch = useAppDispatch()
  const userInfo = useAppSelector((state) => state.userInfo.userInfo)

  useEffect(() => {
    // 如果已经请求过或已有数据，直接返回
    if (hasFetched || userInfo) {
      if (userInfo) hasFetched = true
      return
    }
    hasFetched = true
    dispatch(fetchUserInfo())
  }, [dispatch, userInfo])

  return <Outlet />
}

export const AppRouter: React.FC = () => {
  return (
    <Suspense fallback={<div role="status" style={{ padding: 32 }}>页面加载中…</div>}><Routes>
      <Route path="/demo/lucky-draw" element={<LuckyDraw />} />
      <Route path="/demo/lucky-draw/gift" element={<Gift />} />
      <Route path="/demo/annual-report" element={<AnnualReport />} />
      <Route element={<AppInitializer />}>
        <Route path="/chat" element={<AgentChat standalone />} />
        <Route path="/agent" element={<Navigate replace to="/chat" />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:slug" element={<ArticlePage />} />
          <Route path="editor" element={<Editor />} />
          <Route path="editor/:slug" element={<Editor />} />
          <Route path="about" element={<About />} />
          <Route path="admin" element={<AdminProfile />} />
          <Route path="image" element={<ImageStudio />} />
          <Route path="image-studio" element={<Navigate to="/image" replace />} />
          <Route path="album" element={<Album />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes></Suspense>
  )
}
