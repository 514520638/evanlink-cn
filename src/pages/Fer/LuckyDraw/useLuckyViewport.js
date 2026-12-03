/**
 * [POS] 幸运签移动端画布尺寸、键盘避让与原生文字缩放兼容。
 * [INPUT] React、实际容器/visualViewport。
 * [OUTPUT] useLuckyViewport：手机统一满宽画布、平板竖版居中、字号补偿。
 */
import { useEffect, useRef } from 'react';

// Keep the full-size canvas while the keyboard opens, changes fields, and closes.
export function resolveKeyboardLayout (previous, { width, height, editing }) {
    const rotated = previous.width && Math.abs(width - previous.width) > 40;
    let stageHeight = !previous.stageHeight || rotated ? height : previous.stageHeight;
    const keyboard = !rotated && height < stageHeight - (previous.keyboard ? 40 : 80)
        && (editing || previous.keyboard);
    if (!editing && !keyboard) stageHeight = height;
    return { width, stageHeight, keyboard };
}

export default function useLuckyViewport () {
    const pageRef = useRef(null);
    useEffect(() => {
        const page = pageRef.current;
        if (!page) return undefined;
        const visual = window.visualViewport;
        let frame = null;
        let disposed = false;
        let layout = { width: 0, stageHeight: 0, keyboard: false };
        let revealTimer = null;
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
        svg.appendChild(svgText); probe.appendChild(htmlText); probe.appendChild(svg); page.appendChild(probe);
        const sync = () => {
            frame = null;
            const width = page.clientWidth || window.innerWidth;
            const height = Math.ceil(visual && visual.height ? visual.height : window.innerHeight || document.documentElement.clientHeight);
            if (!(height > 0 && width > 0)) return;
            // Pinch zoom is a user action, not a keyboard resize.
            if (visual && visual.scale && Math.abs(visual.scale - 1) > 0.02) return;
            const focused = document.activeElement;
            const editing = Boolean(focused && page.contains(focused) && (focused.tagName === 'TEXTAREA'
                || (focused.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes(focused.type))));
            const wasKeyboard = layout.keyboard;
            layout = resolveKeyboardLayout(layout, { width, height, editing });
            const { stageHeight, keyboard } = layout;
            const setStyle = (name, value) => {
                if (page.style.getPropertyValue(name) !== value) page.style.setProperty(name, value);
            };
            setStyle('height', `${height}px`);
            setStyle('top', `${visual ? Math.max(0, visual.offsetTop) : 0}px`);
            if (page.dataset.keyboard !== String(keyboard)) page.dataset.keyboard = String(keyboard);
            const mobile = width <= 440;
            const designWidth = stageHeight * 498 / 1080;
            const stageWidth = mobile ? width : designWidth;
            const contentWidth = Math.min(stageWidth, designWidth);
            page.dataset.layout = mobile ? 'mobile' : 'tablet';
            setStyle('--lucky-stage-height', `${stageHeight}px`);
            setStyle('--lucky-stage-width', `${stageWidth}px`);
            setStyle('--lucky-content-width', `${stageWidth}px`);
            setStyle('--lucky-form-width', `${contentWidth}px`);
            setStyle('--lucky-content-height', `${stageHeight}px`);
            setStyle('--lucky-stage-font-size', `${contentWidth * 0.032}px`);
            const htmlWidth = htmlText.getBoundingClientRect().width;
            const svgWidth = svgText.getBoundingClientRect().width;
            const ratio = svgWidth > 0 ? htmlWidth / svgWidth : 1;
            setStyle('--lucky-font-factor', String(Number.isFinite(ratio) && ratio > 1.02 ? Math.max(0.25, 1 / ratio) : 1));
            setStyle('--lucky-input-font-size', `${Math.max(16, contentWidth * 0.032 * 0.94)}px`);
            const fontFactor = Number.isFinite(ratio) && ratio > 1.02 ? Math.max(0.25, 1 / ratio) : 1;
            setStyle('--lucky-reading-font-size', `${contentWidth * 0.032 * 0.94 * fontFactor}px`);
            setStyle('--lucky-agreement-font-size', `${Math.max(10, Math.min(12, contentWidth * 0.028)) * fontFactor}px`);
            setStyle('--lucky-sms-button-font-size', `${12 * fontFactor}px`);
            if (revealTimer !== null) window.clearTimeout(revealTimer);
            if (keyboard && editing) {
                // Wait until the viewport stops moving; never scroll the document or refocus an input.
                revealTimer = window.setTimeout(() => {
                    if (disposed || document.activeElement !== focused || !layout.keyboard) return;
                    const field = focused.getBoundingClientRect();
                    const viewport = page.getBoundingClientRect();
                    const top = viewport.top + 20;
                    const bottom = viewport.bottom - 20;
                    if (field.bottom > bottom) page.scrollTop += field.bottom - bottom;
                    else if (field.top < top) page.scrollTop -= top - field.top;
                }, 120);
            }
            if (!keyboard && wasKeyboard) page.scrollTop = 0;
        };
        const schedule = () => { if (!disposed && frame === null) frame = window.requestAnimationFrame(sync); };
        sync();
        ['resize', 'orientationchange', 'pageshow'].forEach(event => window.addEventListener(event, schedule));
        document.addEventListener('visibilitychange', schedule);
        page.addEventListener('focusin', schedule); page.addEventListener('focusout', schedule);
        if (visual) { visual.addEventListener('resize', schedule); visual.addEventListener('scroll', schedule); }
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
        if (observer) observer.observe(document.documentElement);
        const timers = [100, 350, 800, 1500, 3000].map(delay => window.setTimeout(schedule, delay));
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        return () => {
            disposed = true;
            if (frame !== null) window.cancelAnimationFrame(frame);
            timers.forEach(timer => window.clearTimeout(timer));
            if (revealTimer !== null) window.clearTimeout(revealTimer);
            if (observer) observer.disconnect();
            ['resize', 'orientationchange', 'pageshow'].forEach(event => window.removeEventListener(event, schedule));
            document.removeEventListener('visibilitychange', schedule);
            page.removeEventListener('focusin', schedule); page.removeEventListener('focusout', schedule);
            if (visual) { visual.removeEventListener('resize', schedule); visual.removeEventListener('scroll', schedule); }
            if (probe.parentNode) probe.parentNode.removeChild(probe);
        };
    }, []);
    return pageRef;
}
