import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Layout as AntLayout } from 'antd';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from '../Header/index.tsx';
import { Footer } from '../Footer/index.tsx';
import styles from './Layout.module.css';
import ChatLauncher from '../AgentChat/ChatLauncher';

const { Content } = AntLayout;

export const Layout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);

  const { pathname } = useLocation()
  const contentRef = useRef<HTMLDivElement>(null)
  const previousPath = useRef(pathname)
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const transition = contentRef.current?.animate([
      { opacity: 0.65, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 170, easing: 'cubic-bezier(.2,.75,.25,1)' })
    return () => transition?.cancel()
  }, [pathname])

  const handleToggleCollapse = () => {
    setCollapsed(!collapsed);
  };

  return (
    <AntLayout className={styles.layout}>
      <Header collapsed={collapsed} onToggleCollapse={handleToggleCollapse} />
      <Content className={styles.content}>
        <div ref={contentRef} className={styles.container}>
          <Suspense fallback={<div role="status" style={{ minHeight: 180, padding: 24 }}>页面加载中…</div>}><Outlet /></Suspense>
        </div>
      </Content>
      <Footer />
      <ChatLauncher />
    </AntLayout>
  );
};
