/**
 * [POS] 年度报告 CDN 音效配置与缓存播放控制器。
 * [INPUT] 桌面音效时间点表 CDN、浏览器 fetch/Web Audio（下载、解码与播放）。
 * [OUTPUT] REPORT_SOUNDS、createReportSounds：分幕预请求、单次触发、暂停续播与释放。
 */
export const REPORT_SOUNDS = {
    "openingCurtain": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/94526e024e934c65a3f8256b6913ef9b.mp3",
        "stage": 1,
        "label": "入场窗帘拉动",
        "duration": 2.220408
    },
    "openingMascot": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/d3fa858acef74f7d8a547e7392345fb6.mp3",
        "stage": 1,
        "label": "入场吉祥物亮相",
        "duration": 0.888163
    },
    "openingWhoosh": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/37969b9414f244c4a989dcab82b7ecac.wav",
        "stage": 1,
        "label": "开场镜头推进穿越光幕",
        "duration": 2.03
    },
    "openingText": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/ce5317672f9e4cbfb75075b5d968b912.wav",
        "stage": 2,
        "label": "开篇日期与294天字幕打字机",
        "duration": 1.425
    },
    "thirdPrint": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/f14f487d1019481a9d6b1a2e60612f61.wav",
        "stage": 3,
        "label": "时间的答案打印出纸",
        "duration": 1.444
    },
    "bookText": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/62606523fd994bf4962b0a303ea62ad1.wav",
        "stage": 3,
        "label": "测试本过场字幕打字机",
        "duration": 1.42
    },
    "paperFly": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/26/f23d759370af490dafbccc6e9919849b.mp3",
        "stage": 3,
        "label": "答题纸飞出铺满画面",
        "duration": 2.298776
    },
    "bookCard": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/48ef7248ea004db7bc12ad68fc0c206f.wav",
        "stage": 4,
        "label": "我的测试本卡片入场",
        "duration": 0.395
    },
    "medal": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/cd24e38a63d34f8e8eae523b789f8516.wav",
        "stage": 4,
        "label": "测试本徽章点亮",
        "duration": 0.955
    },
    "testData": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/acfea5e03ba24140bacec115e0fbf205.wav",
        "stage": 4,
        "label": "测试数据首条出现",
        "duration": 0.41
    },
    "cameraText": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/5bcc70d947d54d3687575cba4c14f054.wav",
        "stage": 4,
        "label": "拍立得高光时刻字幕打字机",
        "duration": 1.416
    },
    "cameraPrint": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/25b6cac5d96d48928093f029b13138bc.wav",
        "stage": 4,
        "label": "拍立得闪光快门与出片",
        "duration": 2.1
    },
    "photoZoom": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/2c9e2e9a685c46ddb7529d6d028af21e.wav",
        "stage": 4,
        "label": "照片放大进入晨景",
        "duration": 2.275
    },
    "sunPull": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/7e8e63cdaa4a493096d25872b47878f6.wav",
        "stage": 5,
        "label": "太阳灯绳拉起",
        "duration": 0.607
    },
    "slideNight": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/bb9ef8b7a757403bac45105dd7b0f7d0.wav",
        "stage": 5,
        "label": "舞台木板横移至夜景",
        "duration": 0.823
    },
    "moonDrop": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/499a2bff9c6b4f498d1f8d8548acf41d.wav",
        "stage": 5,
        "label": "月亮挂饰落下",
        "duration": 0.903
    },
    "moonPull": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/e11d992bdf164909b7cce5f8699e28a9.wav",
        "stage": 6,
        "label": "月亮灯绳拉起",
        "duration": 0.605
    },
    "slideStudy": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/e82eae4fe453485390f9b84c3c5e5ff9.wav",
        "stage": 6,
        "label": "舞台木板横移至沙漏场景",
        "duration": 0.789
    },
    "cloudDrop": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/58ea5f3e4b0c40eabc6e86d77759c29e.wav",
        "stage": 6,
        "label": "沙漏场景挂饰落下",
        "duration": 0.767
    },
    "cloudPull": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/62bbed1a18244d2e900b989c7892a768.wav",
        "stage": 7,
        "label": "沙漏场景挂饰收起",
        "duration": 0.64
    },
    "studyClose": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/e983d69ffca246b6afbd645df439a9fb.wav",
        "stage": 7,
        "label": "沙漏场景合幕",
        "duration": 0.719
    },
    "awardOpen": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/b454739b5f2845d69d8604f2cf690734.wav",
        "stage": 7,
        "label": "颁奖夜返场开幕",
        "duration": 0.663
    },
    "awardPhotos": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/e72830dd04f44b90a2fdcc2bdd70208a.wav",
        "stage": 7,
        "label": "返场照片依次浮现",
        "duration": 0.494
    },
    "awardClose": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/01560df14432424c94b56a67876d5a22.wav",
        "stage": 8,
        "label": "返场舞台合幕",
        "duration": 0.622
    },
    "resultOpen": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/5ed9ac4823c2460a90cf22ec499df1cc.wav",
        "stage": 8,
        "label": "运势结果页开幕",
        "duration": 0.675
    },
    "resultTitle": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/4612dd704fc246e8bcf7635ac11172b3.wav",
        "stage": 8,
        "label": "幸运值MAX称号揭晓",
        "duration": 0.736
    },
    "resultCards": {
        "url": "https://guonei-cos.koocdn.com/tong-manage/2026/11/24/5fc35bdfcb364d9cbb62a18d8403a243.wav",
        "stage": 8,
        "label": "三张数据卡依次出现",
        "duration": 0.643
    }
};

export function createReportSounds (runtime = window) {
    const cache = new Map();
    const played = new Set();
    const tracks = new Set();
    const timers = new Set();
    let context = null;
    let disposed = false;
    let muted = false;
    const hidden = () => runtime.document.hidden;
    const getContext = () => {
        if (disposed) throw new Error('Audio disposed');
        if (!context) {
            const AudioContext = runtime.AudioContext || runtime.webkitAudioContext;
            if (!AudioContext) throw new Error('Web Audio unavailable');
            context = new AudioContext();
        }
        return context;
    };
    const decode = async (entry) => {
        if (disposed || !entry.bytes || entry.buffer) return;
        if (!context) {
            const AudioContext = runtime.AudioContext || runtime.webkitAudioContext;
            if (!AudioContext) return;
            try { context = new AudioContext(); } catch (error) { return; }
        }
        if (!entry.decoding) entry.decoding = new Promise((resolve, reject) => {
            context.decodeAudioData(entry.bytes.slice(0), resolve, reject);
        }).then(buffer => { entry.buffer = buffer; }).catch(() => { entry.error = true; });
        await entry.decoding;
    };
    const preload = (id) => {
        if (disposed || !REPORT_SOUNDS[id]) return Promise.resolve();
        const existing = cache.get(id);
        if (existing && !existing.error) return existing.promise.then(() => decode(existing));
        const controller = new runtime.AbortController();
        const entry = { controller, bytes: null, buffer: null, error: false };
        cache.set(id, entry);
        const timeout = runtime.setTimeout(() => controller.abort(), 20000);
        entry.promise = runtime.fetch(REPORT_SOUNDS[id].url, { credentials: 'omit', signal: controller.signal })
            .then(response => { if (!response.ok) throw new Error('Sound download failed'); return response.arrayBuffer(); })
            .then(bytes => { if (!bytes.byteLength) throw new Error('Empty sound'); entry.bytes = bytes; return disposed ? undefined : decode(entry); })
            .catch(() => { entry.error = true; })
            .finally(() => runtime.clearTimeout(timeout));
        return entry.promise;
    };
    const unlock = () => {
        if (disposed) return;
        try {
            const AudioContext = runtime.AudioContext || runtime.webkitAudioContext;
            if (!AudioContext) return;
            if (!context) context = new AudioContext();
            if (context.state === 'suspended') context.resume().catch(() => {});
            cache.forEach(entry => { decode(entry); });
        } catch (error) { /* 音效不阻断页面。 */ }
    };
    const detach = (track) => {
        if (!track.source) return;
        track.source.onended = null;
        try { track.source.stop(); } catch (error) { /* 已结束。 */ }
        track.source.disconnect();
        track.source = null;
    };
    const start = (track) => {
        if (!context || context.state !== 'running' || muted || hidden() || disposed) return;
        if (track.offset >= track.buffer.duration) { tracks.delete(track); return; }
        const source = context.createBufferSource();
        source.buffer = track.buffer;
        source.connect(context.destination);
        track.source = source;
        track.startedAt = context.currentTime;
        source.onended = () => { source.disconnect(); tracks.delete(track); };
        source.start(0, track.offset);
    };
    const playOnce = (id, key = id, group = 'animation') => {
        if (disposed || played.has(key)) return;
        played.add(key);
        if (muted || hidden()) return;
        const entry = cache.get(id);
        // 不在下载结束后补播过期音效，避免与下一幕错位。
        if (!entry || !entry.buffer || !context || context.state !== 'running') { preload(id); return; }
        const track = { buffer: entry.buffer, offset: 0, source: null, group };
        tracks.add(track);
        start(track);
    };
    const pauseGroup = (group) => {
        tracks.forEach(track => {
            if (track.group === group && track.source) {
                track.offset += context.currentTime - track.startedAt;
                detach(track);
            }
        });
    };
    const resumeGroup = group => { tracks.forEach(track => { if (track.group === group && !track.source) start(track); }); };
    const stopGroup = (group) => {
        tracks.forEach(track => { if (!group || track.group === group) { detach(track); tracks.delete(track); } });
    };
    const cancelTimers = () => { timers.forEach(id => runtime.clearTimeout(id)); timers.clear(); };
    return {
        unlock,
        getContext,
        preloadStage: stage => Promise.all(Object.keys(REPORT_SOUNDS).filter(id => REPORT_SOUNDS[id].stage <= stage).map(preload)),
        playOnce, pauseGroup, resumeGroup, stopGroup,
        scheduleOnce (id, delay, key = id) {
            const timer = runtime.setTimeout(() => { timers.delete(timer); playOnce(id, key); }, delay);
            timers.add(timer);
            return () => { runtime.clearTimeout(timer); timers.delete(timer); };
        },
        setMuted (value) { muted = value; if (muted) { cancelTimers(); stopGroup(); } },
        onVisibilityChange () { if (hidden()) { cancelTimers(); pauseGroup('video'); stopGroup('animation'); } },
        dispose () {
            disposed = true;
            cancelTimers(); stopGroup();
            cache.forEach(entry => entry.controller.abort()); cache.clear();
            if (context && context.state !== 'closed') context.close().catch(() => {});
        }
    };
}
