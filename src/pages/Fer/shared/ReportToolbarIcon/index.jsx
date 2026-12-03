/**
 * [POS] 年报/幸运签顶部图标预加载与失败兜底。
 * [INPUT] React、调用方 CDN 图标清单。
 * [OUTPUT] useToolbarIcons 就绪状态、ReportToolbarIcon（CDN 图片失败时使用 SVG 图标）。
 */
import React, { useEffect, useState } from 'react';

export function useToolbarIcons (assets) {
    const [state, setState] = useState({});
    useEffect(() => {
        let cancelled = false;
        setState({});
        const cleanups = Object.entries(assets).map(([name, src]) => {
            const image = new Image();
            let settled = false;
            const finish = status => {
                if (cancelled || settled) return;
                settled = true;
                window.clearTimeout(timer);
                setState(previous => ({ ...previous, [name]: status }));
            };
            const timer = window.setTimeout(() => finish('error'), 10000);
            image.onload = () => {
                if (typeof image.decode === 'function') image.decode().then(() => finish('ready')).catch(() => finish('error'));
                else finish('ready');
            };
            image.onerror = () => finish('error');
            image.src = src;
            return () => { window.clearTimeout(timer); image.onload = null; image.onerror = null; };
        });
        return () => { cancelled = true; cleanups.forEach(cleanup => cleanup()); };
    }, [assets]);
    return { ready: Object.keys(assets).every(name => state[name] === 'ready' || state[name] === 'error'), state };
}

export default function ReportToolbarIcon ({ name, src, status }) {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [src]);
    if (status !== 'error' && !failed) return <img src={src} alt='' onError={() => setFailed(true)} />;
    return (
        <svg viewBox='0 0 48 48' width='100%' height='100%' aria-hidden='true' focusable='false' style={{ display: 'block' }}>
            <circle cx='24' cy='24' r='24' fill='#000' fillOpacity='0.28' />
            <g fill='none' stroke='#fff' strokeWidth='2.4' strokeLinecap='round' strokeLinejoin='round'>
                {name === 'back' ? <path d='M28 13 17 24l11 11' /> : (
                    <>
                        <path d='M12 19h6l8-6v22l-8-6h-6z' />
                        {name === 'soundOff' ? <path d='m32 19 7 10m0-10-7 10' /> : <path d='M31 19c3 3 3 7 0 10m4-15c6 6 6 14 0 20' />}
                    </>
                )}
            </g>
        </svg>
    );
}
