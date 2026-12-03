/**
 * [POS] 幸运签分享链接、复制内容与高清海报生成。
 * [INPUT] 页面地址 (POS: 生成当前站点的演示链接)、poster (POS: 设计稿海报与二维码生成)。
 * [OUTPUT] resolveShareLink、buildShareText、copyShareText、createSharePoster。
 */
export function resolveShareLink(href) {
    const url = new URL('/demo/lucky-draw', href);
    url.searchParams.set('sc', 'demo');
    return url.toString();
}

export const buildShareText = (url, fortune) => `${url}\n我抽到了「${fortune.title}」！${fortune.content}`;

export async function copyShareText (text) {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch (error) {
        // Older WebViews can still support selection-based copying.
    }
    const active = document.activeElement;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.readOnly = true;
    textarea.style.cssText = 'position:fixed;left:-9999px;top:0;font-size:16px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (error) { copied = false; }
    textarea.remove();
    if (active && active.focus) active.focus();
    return copied;
}

export async function createSharePoster (result, url) {
    const module = await import('./poster');
    return module.default(result, url);
}
