/**
 * [POS] 页面内资源缓存和限流队列；媒体完整下载为 Blob，图片加载并解码。
 * [INPUT] CDN URL (POS: 图片/媒体资源)。
 * [OUTPUT] createResourceLoader: 两路并发、优先级、失败重试及卸载清理。
 */
export default function createResourceLoader () {
    const cache = new Map();
    const queue = [];
    const objectUrls = new Set();
    let active = 0;
    let disposed = false;
    const abortError = () => new Error('资源加载已取消');
    const execute = record => new Promise((resolve, reject) => {
        if (record.type === 'image') {
            const image = new Image();
            const timer = window.setTimeout(() => finish(new Error('图片加载超时')), 30000);
            let done = false;
            const finish = (error) => {
                if (done) return;
                done = true;
                window.clearTimeout(timer);
                image.onload = null;
                image.onerror = null;
                if (error) { image.src = ''; reject(error); } else resolve(image);
            };
            record.cancel = () => finish(abortError());
            image.onload = () => {
                const decoding = image.decode ? image.decode() : Promise.resolve();
                decoding.then(() => finish()).catch(() => finish(new Error('图片解码失败')));
            };
            image.onerror = () => finish(new Error('图片加载失败'));
            image.src = record.url;
        } else {
            const xhr = new XMLHttpRequest();
            let done = false;
            const finish = (error, value) => {
                if (done) return;
                done = true;
                xhr.onload = null;
                xhr.onerror = null;
                xhr.ontimeout = null;
                xhr.onabort = null;
                if (error) reject(error); else resolve(value);
            };
            record.cancel = () => { xhr.abort(); finish(abortError()); };
            xhr.open('GET', record.url, true);
            xhr.responseType = 'blob';
            xhr.timeout = 45000;
            xhr.onload = () => {
                if (xhr.status < 200 || xhr.status >= 300 || !xhr.response || !xhr.response.size) {
                    finish(new Error('媒体下载失败')); return;
                }
                const url = URL.createObjectURL(xhr.response);
                objectUrls.add(url);
                finish(null, url);
            };
            xhr.onerror = () => finish(new Error('媒体下载失败'));
            xhr.ontimeout = () => finish(new Error('媒体下载超时'));
            xhr.onabort = () => finish(abortError());
            xhr.send();
        }
    });
    const startRecord = (record) => {
        record.started = true;
        active += 1;
        execute(record).then((value) => {
            record.value = value;
            record.resolve(value);
        }).catch((error) => {
            if (cache.get(record.key) === record) cache.delete(record.key);
            record.reject(error);
        }).finally(() => { active -= 1; pump(); });
    };
    const pump = () => {
        if (disposed) return;
        queue.sort((a, b) => a.priority - b.priority);
        while (active < 2 && queue.length) startRecord(queue.shift());
    };
    const load = (type, url, priority = 1) => {
        if (disposed) return Promise.reject(abortError());
        const key = `${type}:${url}`;
        const cached = cache.get(key);
        if (cached) { cached.priority = Math.min(cached.priority, priority); pump(); return cached.promise; }
        const record = {
            type, url, key, priority
        };
        record.promise = new Promise((resolve, reject) => { record.resolve = resolve; record.reject = reject; });
        cache.set(key, record);
        queue.push(record);
        pump();
        return record.promise;
    };
    return {
        image: (url, priority) => load('image', url, priority),
        media: (url, priority) => load('media', url, priority),
        invalidateMedia: (url) => {
            const key = `media:${url}`;
            const record = cache.get(key);
            if (!record) return;
            if (record.cancel && !record.value) record.cancel();
            else if (!record.started) { queue.splice(queue.indexOf(record), 1); record.reject(abortError()); }
            if (record.value) { URL.revokeObjectURL(record.value); objectUrls.delete(record.value); }
            cache.delete(key);
        },
        dispose: () => {
            disposed = true;
            cache.forEach((record) => { if (record.cancel && !record.value) record.cancel(); else if (!record.started) record.reject(abortError()); });
            queue.length = 0;
            objectUrls.forEach(url => URL.revokeObjectURL(url));
            objectUrls.clear();
            cache.clear();
        }
    };
}
