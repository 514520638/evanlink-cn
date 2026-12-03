/** [POS] 解签正文自适应。 [INPUT] 签牌内固定正文区域与文本。 [OUTPUT] 不越出签面的字号。 */
import { useLayoutEffect, useRef } from 'react';

export function fitReadingText (element) {
    if (!element || !element.clientWidth || !element.clientHeight) return;
    element.style.fontSize = '';
    element.style.lineHeight = '';
    const base = parseFloat(window.getComputedStyle(element).fontSize) || 12;
    const fits = () => element.scrollHeight <= element.clientHeight && element.scrollWidth <= element.clientWidth;
    if (fits()) return;
    // Preserve the design size for short text, and find the largest fitting size for long text.
    let low = Math.min(8, base);
    let high = base;
    element.style.fontSize = `${low}px`;
    if (!fits()) {
        element.style.lineHeight = '1.4';
        // Extremely long server content remains scrollable within the plaque instead of being cut off.
        if (!fits()) return;
    }
    for (let i = 0; i < 10; i += 1) {
        const middle = (low + high) / 2;
        element.style.fontSize = `${middle}px`;
        if (fits()) low = middle;
        else high = middle;
    }
    element.style.fontSize = `${Math.floor(low * 10) / 10}px`;
}

export default function useFitReadingText (visible, verse, meaning) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const element = ref.current;
        if (!visible || !element) return undefined;
        let frame = null;
        let disposed = false;
        const fit = () => { frame = null; if (!disposed) fitReadingText(element); };
        const schedule = () => { if (!disposed && frame === null) frame = window.requestAnimationFrame(fit); };
        fit();
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
        if (observer) observer.observe(element);
        window.addEventListener('resize', schedule);
        window.addEventListener('orientationchange', schedule);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        return () => {
            disposed = true;
            if (frame !== null) window.cancelAnimationFrame(frame);
            if (observer) observer.disconnect();
            window.removeEventListener('resize', schedule);
            window.removeEventListener('orientationchange', schedule);
        };
    }, [visible, verse, meaning]);
    return ref;
}
