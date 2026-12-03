/**
 * [POS] 分享弹层尺寸与原生文字缩放兼容。
 * [INPUT] 弹层/面板 DOM、可选宽度或画布比例、浏览器视口。
 * [OUTPUT] 像素单位 CSS 变量，不依赖 min()/dvh 或页面外部 rem 设置。
 */
import { useLayoutEffect } from 'react';

export default function useShareLayout ({
    open, overlay, panel, panelMaxWidth, panelAspectRatio, previewOnly, isPoster
}) {
    useLayoutEffect(() => {
        const root = overlay.current;
        if (!open || !root || !panel.current) return undefined;
        let disposed = false;
        let frame = null;
        const probe = document.createElement('div');
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;white-space:nowrap;';
        const htmlText = document.createElement('span');
        htmlText.textContent = 'MMMMMMMMMM';
        htmlText.style.cssText = 'display:inline-block;font:400 20px/1 Arial,sans-serif;letter-spacing:0;padding:0;margin:0;border:0;';
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '400'); svg.setAttribute('height', '50');
        const svgText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        svgText.setAttribute('x', '0'); svgText.setAttribute('y', '30');
        svgText.setAttribute('font-family', 'Arial,sans-serif'); svgText.setAttribute('font-size', '20');
        svgText.setAttribute('font-weight', '400'); svgText.textContent = htmlText.textContent;
        svg.appendChild(svgText); probe.appendChild(htmlText); probe.appendChild(svg); root.appendChild(probe);
        const widthProbe = document.createElement('div');
        widthProbe.style.cssText = 'position:absolute;height:0;visibility:hidden;pointer-events:none;';
        root.appendChild(widthProbe);
        const set = (name, value) => { if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value); };
        const sync = () => {
            frame = null;
            if (disposed) return;
            const viewport = window.visualViewport;
            const width = Math.min(root.clientWidth || window.innerWidth, viewport && viewport.width ? viewport.width : window.innerWidth);
            const height = Math.min(root.clientHeight || window.innerHeight, viewport && viewport.height ? viewport.height : window.innerHeight);
            if (!(width > 0 && height > 0)) return;
            let bound = width;
            if (Number.isFinite(panelAspectRatio) && panelAspectRatio > 0) bound = Math.min(bound, height * panelAspectRatio);
            else if (panelMaxWidth) {
                widthProbe.style.width = '';
                widthProbe.style.width = typeof panelMaxWidth === 'number' ? `${panelMaxWidth}px` : panelMaxWidth;
                if (widthProbe.style.width && widthProbe.getBoundingClientRect().width > 0) bound = Math.min(bound, widthProbe.getBoundingClientRect().width);
            }
            const unit = Math.min(44, width / 7.5, bound / 7.5);
            const ratio = htmlText.getBoundingClientRect().width / (svgText.getBoundingClientRect().width || 1);
            const fontFactor = Number.isFinite(ratio) && ratio > 1.02 ? Math.max(0.25, 1 / ratio) : 1;
            set('--share-unit', `${unit}px`);
            set('--share-font-factor', String(fontFactor));
            // Resolve size arithmetic here: older WebViews may reject compound CSS calc().
            [-0.02, 0.02, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.28, 0.36, 0.4, 0.48, 0.6, 0.64, 0.72, 0.88, 0.96, 3.6, 8.4].forEach((factor) => {
                set(`--share-size-${String(factor).replace('.', '-')}`, `${unit * factor}px`);
            });
            [0.24, 0.26, 0.32, 0.56].forEach((factor) => {
                set(`--share-font-${String(factor).replace('.', '-')}`, `${unit * factor * fontFactor}px`);
            });
            set('--share-sheet-width', `${Math.min(bound, unit * 7.5)}px`);
            set('--share-sheet-height', `${height * 0.9}px`);
            set('--share-preview-width', `${Math.min(width * 0.7, unit * 7.2)}px`);
            const toolsHeight = previewOnly ? 44 + unit * 0.48 : panel.current.getBoundingClientRect().height;
            set('--share-preview-height', `${Math.max(1, Math.min(height * (previewOnly ? 0.8 : 0.58), height - toolsHeight - unit * 0.96))}px`);
        };
        const schedule = () => { if (!disposed && frame === null) frame = window.requestAnimationFrame(sync); };
        sync();
        window.addEventListener('resize', schedule);
        window.addEventListener('orientationchange', schedule);
        window.addEventListener('pageshow', schedule);
        if (window.visualViewport) window.visualViewport.addEventListener('resize', schedule);
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
        if (observer) { observer.observe(root); observer.observe(panel.current); }
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        return () => {
            disposed = true;
            if (frame !== null) window.cancelAnimationFrame(frame);
            if (observer) observer.disconnect();
            window.removeEventListener('resize', schedule);
            window.removeEventListener('orientationchange', schedule);
            window.removeEventListener('pageshow', schedule);
            if (window.visualViewport) window.visualViewport.removeEventListener('resize', schedule);
            probe.remove(); widthProbe.remove();
        };
    }, [open, panelMaxWidth, panelAspectRatio, previewOnly, isPoster]);
}
