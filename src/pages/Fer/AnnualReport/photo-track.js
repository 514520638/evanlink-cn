/**
 * [POS] 剪辑版相机视频末帧上的拍立得取景与出纸几何配置。
 * [INPUT] FIFTH_VIDEO_URL 1c4f2f40... 的显示帧（300×628，已考虑视频像素宽高比）。
 * [OUTPUT] CAMERA_PHOTO_STYLE：照片放大到正常比例与显示窗口向四周展开同步进行。
 */
export function getCameraPhotoStyle ({ canvasWidth = 7.5, videoScale = 1, videoOffsetY = 0 } = {}) {
const canvasHeight = 16.24;
const imageSize = 3.24 * videoScale;
const paperWidth = 3.6 * videoScale;
const paperHeight = 4.2 * videoScale;
const border = (paperWidth - imageSize) / 2;
const cropSize = Math.min(6.9, canvasWidth);
const cropLeft = (canvasWidth - cropSize) / 2;
const scale = imageSize / cropSize;
const slotY = 6.31 * videoScale + videoOffsetY;
const cropTop = 6.5;
const paperTop = cropTop - border / scale;
const landY = slotY - paperTop * scale;
return {
    '--camera-photo-x': `${(canvasWidth - canvasWidth * scale) / 2}rem`,
    '--camera-photo-start-y': `${landY - paperHeight}rem`,
    '--camera-photo-land-y': `${landY}rem`,
    '--camera-slot-y': `${slotY}rem`,
    '--camera-photo-scale': String(scale),
    '--camera-photo-crop-top': `${cropTop}rem`,
    '--camera-photo-crop-left': `${cropLeft}rem`,
    '--camera-photo-crop-right': `${cropLeft}rem`,
    '--camera-photo-crop-bottom': `${canvasHeight - cropTop - cropSize}rem`,
    '--camera-photo-image-size': `${cropSize}rem`,
    '--camera-paper-x': `${cropLeft - border / scale}rem`,
    '--camera-paper-y': `${paperTop}rem`,
    '--camera-paper-width': `${paperWidth / scale}rem`,
    '--camera-paper-height': `${paperHeight / scale}rem`,
    '--camera-photo-duration': '2200ms',
    '--camera-morph-ease': 'cubic-bezier(0.55, 0.05, 0.85, 0.45)'
};

}

export default getCameraPhotoStyle();
