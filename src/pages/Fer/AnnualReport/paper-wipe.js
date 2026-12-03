/**
 * [POS] 根据报纸实际变换后的下斜边，计算旧画面的保留区域。
 * [INPUT] 报纸尺寸、CSS 变换矩阵/中心、画布尺寸（沿用现有报纸 PNG）。
 * [OUTPUT] getPaperWipeClip：报纸扫过处露出第四幕，两个背景均不移动。
 */
export function getPaperWipeClip ({ width, height, left, top, originX, originY, matrix, canvasWidth, canvasHeight, started = false }) {
    const full = `polygon(0px 0px, ${canvasWidth}px 0px, ${canvasWidth}px ${canvasHeight}px, 0px ${canvasHeight}px)`;
    if (!matrix || matrix.length !== 6 || !(width > 0 && height > 0)) return { clipPath: full, started };
    const [a, b, c, d, e, f] = matrix;
    const project = (x, y) => ({
        x: left + originX + a * (x - originX) + c * (y - originY) + e,
        y: top + originY + b * (x - originX) + d * (y - originY) + f
    });
    // PNG 为 1029×1023；取下斜边内侧，避免透明绒边露出旧背景。
    const start = project(width * 103 / 1029, height * 423 / 1023);
    const end = project(width * 680 / 1029, height * 992 / 1023);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const side = point => dx * (point.y - start.y) - dy * (point.x - start.x);
    const input = [{ x: 0, y: 0 }, { x: canvasWidth, y: 0 }, { x: canvasWidth, y: canvasHeight }, { x: 0, y: canvasHeight }];
    const polygon = [];
    const crossings = [];
    input.forEach((point, index) => {
        const previous = input[(index + input.length - 1) % input.length];
        const pSide = side(previous);
        const sideNow = side(point);
        if ((pSide <= 0) !== (sideNow <= 0)) {
            const ratio = pSide / (pSide - sideNow);
            const intersection = { x: previous.x + (point.x - previous.x) * ratio, y: previous.y + (point.y - previous.y) * ratio };
            polygon.push(intersection);
            crossings.push(intersection);
        }
        if (sideNow <= 0) polygon.push(point);
    });
    // 报纸还很小、未遮住画布边界时，不延长斜线提前切掉旧页面。
    if (!started && crossings.some(point => {
        const t = Math.abs(dx) > Math.abs(dy) ? (point.x - start.x) / dx : (point.y - start.y) / dy;
        return !Number.isFinite(t) || t < 0 || t > 1;
    })) return { clipPath: full, started: false };
    if (!polygon.length) return { clipPath: 'polygon(0px 0px, 0px 0px, 0px 0px)', started: true };
    return {
        clipPath: `polygon(${polygon.map(point => `${point.x.toFixed(3)}px ${point.y.toFixed(3)}px`).join(', ')})`,
        started: started || crossings.length > 0
    };
}
