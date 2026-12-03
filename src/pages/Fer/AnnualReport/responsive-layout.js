/**
 * [POS] 年度报告手机/平板分层画布尺寸及视频取景几何。
 * [INPUT] 可用视口、根字号、当前视频原始尺寸。
 * [OUTPUT] calculateReportLayout：背景满宽，前景独立居中，平板保持竖版。
 */
export function calculateReportLayout ({ width, height, rootRem, videoWidth = 750, videoHeight = 1624 }) {
    const mobile = width <= 440;
    const scale = height / (16.24 * rootRem);
    const canvasWidth = mobile ? width / (rootRem * scale) : 7.5;
    const contentScale = Math.min(1, canvasWidth / 7.5);
    const step = canvasWidth + 2.59;
    const baselineVideoScale = Math.max(7.5 / videoWidth, 16.24 / videoHeight);
    const videoScale = Math.max(canvasWidth / videoWidth, 16.24 / videoHeight) / baselineVideoScale;
    const videoOffsetY = mobile ? videoScale * (videoHeight * baselineVideoScale - 16.24) / 2 : 0;
    const filmWidth = Math.min(6.5, canvasWidth * 0.88);
    const bookWidth = Math.min(7.03, canvasWidth * 0.94);
    return {
        mobile, scale, canvasWidth, contentScale, videoScale, videoOffsetY,
        variables: {
            '--report-canvas-width': `${canvasWidth}rem`,
            '--report-content-offset': `${(canvasWidth - 7.5) / 2}rem`,
            '--report-content-scale': String(contentScale),
            '--report-scene-step': `${step}rem`,
            '--report-world-width': `${canvasWidth * 3 + 2.59 * 2}rem`,
            '--report-backdrop-first-width': `${canvasWidth + 1.295}rem`,
            '--report-backdrop-middle-left': `${canvasWidth + 1.295}rem`,
            '--report-backdrop-middle-width': `${canvasWidth + 2.59}rem`,
            '--report-backdrop-last-left': `${2 * step - 1.295}rem`,
            '--report-study-background-width': `${Math.max(11.5, canvasWidth + 1.295)}rem`,
            '--report-wipe-width': `${8 * Math.max(1, canvasWidth / 7.5)}rem`,
            '--report-projector-scale': String(Math.min(1, canvasWidth * 0.96 / 7.8)),
            '--report-opening-button-y': `${Math.min(15, 12.72 * videoScale + videoOffsetY)}rem`,
            '--report-book-copy-top': `${Math.min(12, Math.max(9.5816, 7.5 * videoScale + videoOffsetY + 0.45))}rem`,
            '--report-film-width': `${filmWidth}rem`,
            '--report-film-height': `${filmWidth * 10.41 / 6.5}rem`,
            '--report-book-width': `${bookWidth}rem`,
            '--report-book-height': `${bookWidth * 1091 / 703}rem`,
            '--report-book-copy-scale': String(bookWidth / 7.03),
            '--report-video-scale': String(videoScale),
            '--report-video-offset-y': `${videoOffsetY}rem`
        }
    };
}
