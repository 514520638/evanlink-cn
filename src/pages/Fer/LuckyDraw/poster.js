/**
 * [POS] 按分享海报设计绘制独立高清 PNG，不截图页面，避免动画/视口影响海报。
 * [INPUT] 固定 CDN 素材、实际抽签结果、分享 URL、qrcode 模块矩阵。
 * [OUTPUT] createPoster: 包含同一签名/学神与可扫描二维码的 PNG data URL。
 */
import logo from '../shared/image/xdf__logo.png';
import { resultAssets } from './result-data';

const base = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/23/';
const art = {
    background: resultAssets.background,
    white: `${base}76a222b2034047449a27ce33f8c03b33.png`,
    blue: `${base}d6653ba6b8bb49a8bb1e163f5b21e0e6.png`,
    brown: `${base}dc2a0b305ca54b10b72c16afd674df4f.png`,
    purple: `${base}c528a12d1af044ba9ccb9cdabba2ab71.png`,
    footer: `${base}9f0823ac08ce4c6989fbd962eeb54303.png`,
    arrow: `${base}2b70fa16b425421fbc02198fa280dd9f.png`,
    arrowMuted: `${base}8a578f6cb9894bc199b300f06341b6b5.png`
};
const images = new Map();
const loadImage = (url) => {
    if (!images.has(url)) {
        const promise = new Promise((resolve, reject) => {
            const image = new Image();
            const timer = window.setTimeout(() => fail(), 20000);
            const fail = () => {
                window.clearTimeout(timer);
                image.onload = null; image.onerror = null;
                const error = new Error('海报素材加载失败，请重试');
                error.resource = url;
                reject(error);
            };
            image.crossOrigin = 'anonymous';
            image.onload = () => {
                const decode = image.decode ? image.decode() : Promise.resolve();
                decode.then(() => { window.clearTimeout(timer); resolve(image); }).catch(fail);
            };
            image.onerror = fail;
            image.src = url;
        }).catch((error) => { images.delete(url); throw error; });
        images.set(url, promise);
    }
    return images.get(url);
};

export default async function createPoster (result, url) {
    const module = await import('qrcode');
    const QRCode = module.default || module;
    const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
    const urls = {
        ...art, logo, card: resultAssets.redCard, rank: resultAssets.rank, scholar: result.scholar.image, ...(result.fortune.image ? { title: result.fortune.image } : {})
    };
    const loaded = {};
    const entries = Object.entries(urls);
    // Bound image work so generation remains responsive on mobile.
    let next = 0;
    await Promise.all([0, 1].map(async () => {
        while (next < entries.length) {
            const [key, source] = entries[next++];
            loaded[key] = await loadImage(source); // eslint-disable-line no-await-in-loop
        }
    }));
    const width = 750;
    const height = 1360;
    const qrBox = { x: 544, y: 1120, size: 158 };
    const modules = qr.modules.size + 8;
    const scale = Math.max(2, Math.ceil((modules * 2) / (qrBox.size - 12)));
    const canvas = document.createElement('canvas');
    canvas.width = width * scale; canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('当前环境无法生成海报');
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(loaded.background, 0, 0, width, height);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, width, height);
    const draw = (image, x, y, w) => ctx.drawImage(image, x, y, w, w * image.height / image.width);
    draw(loaded.logo, 40, 42, 370);
    draw(loaded.white, -10, 315, 170);
    draw(loaded.blue, -6, 580, 170);
    draw(loaded.brown, 595, 280, 175);
    draw(loaded.purple, 595, 550, 175);
    const card = {
        x: 180, y: 98, w: 390, h: 1024
    };
    ctx.drawImage(loaded.card, card.x, card.y, card.w, card.h);
    draw(loaded.scholar, card.x + card.w * 0.21, card.y + card.h * 0.16, card.w * 0.58);
    draw(loaded.rank, card.x + card.w * 0.21, card.y + card.h * 0.412, card.w * 0.58);
    const title = {
        x: card.x + card.w * 0.1935, y: card.y + card.h * 0.497, w: card.w * 0.613, h: card.h * 0.252
    };
    if (loaded.title) {
        const factor = Math.min(title.w / loaded.title.width, title.h / loaded.title.height);
        const w = loaded.title.width * factor; const h = loaded.title.height * factor;
        ctx.drawImage(loaded.title, title.x + (title.w - w) / 2, title.y + (title.h - h) / 2, w, h);
    } else {
        const chars = Array.from(result.fortune.title);
        const rows = Math.ceil(chars.length / 2);
        const size = Math.min(96, title.h / rows / 1.2);
        ctx.fillStyle = '#fff8d7'; ctx.font = `bold ${size}px "STKaiti", "KaiTi", serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        chars.forEach((char, i) => ctx.fillText(char, title.x + title.w * (i % 2 ? 0.75 : 0.25), title.y + title.h * (Math.floor(i / 2) + 0.5) / rows));
    }
    // The footer artwork already includes the CTA; draw the two supplied arrows separately.
    const footerScale = 480 / 618;
    ctx.drawImage(loaded.footer, 0, 0, 550, 317, 45, 1058, 550 * footerScale, 317 * footerScale);
    draw(loaded.arrow, 45 + 560 * footerScale, 1058 + 241 * footerScale, 24 * footerScale);
    draw(loaded.arrowMuted, 45 + 592 * footerScale, 1058 + 241 * footerScale, 24 * footerScale);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    // Rounded outer box; the QR itself retains a square, four-module quiet zone.
    const { x, y, size } = qrBox; const radius = 8;
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + size, y, x + size, y + size, radius);
    ctx.arcTo(x + size, y + size, x, y + size, radius);
    ctx.arcTo(x, y + size, x, y, radius);
    ctx.arcTo(x, y, x + size, y, radius);
    ctx.fill();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const pixels = Math.floor((qrBox.size * scale) / modules);
    const originX = Math.round(qrBox.x * scale + (qrBox.size * scale - modules * pixels) / 2);
    const originY = Math.round(qrBox.y * scale + (qrBox.size * scale - modules * pixels) / 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(originX, originY, modules * pixels, modules * pixels);
    ctx.fillStyle = '#000';
    for (let row = 0; row < qr.modules.size; row++) {
        for (let column = 0; column < qr.modules.size; column++) {
            if (qr.modules.get(row, column)) ctx.fillRect(originX + (column + 4) * pixels, originY + (row + 4) * pixels, pixels, pixels);
        }
    }
    ctx.restore();
    if (!canvas.toBlob) return canvas.toDataURL('image/png');
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) { reject(new Error('海报编码失败')); return; }
            const reader = new FileReader();
            reader.onload = () => {
                const data = reader.result;
                canvas.width = 0;
                canvas.height = 0;
                resolve(data);
            };
            reader.onerror = () => reject(new Error('海报读取失败'));
            reader.readAsDataURL(blob);
        }, 'image/png');
    });
}
