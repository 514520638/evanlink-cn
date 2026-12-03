/**
 * [POS] 使用 Web Audio 解码、循环播放背景音乐，统一原生音频引擎。
 * [INPUT] 完整下载后的 Blob URL、可选共享 AudioContext。
 * [OUTPUT] createBufferMusic：兼容当前媒体调用的播放、暂停、进度及就绪事件。
 */
export function createBufferMusic ({
    getContext, runtime = window, gain = 1, compressPeaks = false
} = {}) {
    let ownContext = null;
    let engineRef = null;
    let outputGain = null;
    let compressor = null;
    let buffer = null;
    let source = null;
    let offset = 0;
    let startedAt = 0;
    let src = '';
    let error = null;
    let loading = Promise.resolve();
    let generation = 0;
    let playback = 0;
    let controller = null;
    let disposed = false;
    const listeners = new Map();
    const stateChanged = () => {
        if (!disposed) emit('contextstatechange');
    };
    const context = () => {
        if (engineRef) return engineRef;
        if (getContext) engineRef = getContext();
        else if (!ownContext) {
            const AudioContext = runtime.AudioContext || runtime.webkitAudioContext;
            if (!AudioContext) throw new Error('Web Audio unavailable');
            ownContext = new AudioContext();
        }
        if (!engineRef) engineRef = ownContext;
        if (engineRef.addEventListener) engineRef.addEventListener('statechange', stateChanged);
        return engineRef;
    };
    const emit = (type) => { (listeners.get(type) || []).forEach(listener => listener({ type, currentTarget: player, target: player })); };
    const output = (engine) => {
        if (gain === 1 && !compressPeaks) return engine.destination;
        if (!outputGain) {
            outputGain = engine.createGain();
            outputGain.gain.value = gain;
            if (compressPeaks) {
                compressor = engine.createDynamicsCompressor();
                compressor.threshold.value = -3;
                compressor.knee.value = 0;
                compressor.ratio.value = 20;
                compressor.attack.value = 0.003;
                compressor.release.value = 0.15;
                outputGain.connect(compressor);
                compressor.connect(engine.destination);
            } else outputGain.connect(engine.destination);
        }
        return outputGain;
    };
    const position = () => (buffer ? (offset + (source ? context().currentTime - startedAt : 0)) % buffer.duration : offset);
    const detach = () => {
        if (!source) return;
        source.onended = null;
        try { source.stop(); } catch (e) { /* 已结束。 */ }
        source.disconnect(); source = null;
    };
    const pause = () => {
        playback += 1;
        offset = position();
        detach(); emit('pause');
    };
    const player = {
        get src () { return src; },
        set src (value) { src = value || ''; },
        get currentSrc () { return src; },
        get currentTime () { return position(); },
        set currentTime (value) { const playing = Boolean(source); pause(); offset = Math.max(0, Number(value) || 0); if (playing) player.play().catch(() => {}); },
        get duration () { return buffer ? buffer.duration : NaN; },
        get paused () { return !source; },
        get readyState () { return buffer ? 4 : 0; },
        get error () { return error; },
        get contextState () { return engineRef ? engineRef.state : 'uninitialized'; },
        unlock () {
            if (disposed || runtime.document.hidden) return;
            // Invoke resume inside the real gesture, before loading awaits or React effects.
            try {
                const engine = context();
                if (engine.state !== 'running') engine.resume().catch(() => {});
            } catch (reason) { /* Normal play() reports unsupported audio engines. */ }
        },
        load () {
            const version = ++generation;
            pause(); offset = 0; buffer = null; error = null;
            if (controller) controller.abort();
            if (!src || disposed) { loading = Promise.resolve(); return; }
            controller = new runtime.AbortController();
            loading = runtime.fetch(src, { signal: controller.signal }).then((response) => {
                if (!response.ok) throw new Error('Music read failed');
                return response.arrayBuffer();
            }).then(bytes => new Promise((resolve, reject) => context().decodeAudioData(bytes, resolve, reject))).then((decoded) => {
                if (disposed || version !== generation) return;
                buffer = decoded;
                emit('loadedmetadata'); emit('canplay');
            })
                .catch((reason) => {
                    if (disposed || version !== generation) return;
                    error = reason; emit('error');
                });
        },
        async play () {
            if (disposed) throw new Error('Player disposed');
            const request = ++playback;
            await loading;
            if (disposed || request !== playback || runtime.document.hidden) return;
            if (!buffer) throw error || new Error('Music is not ready');
            const engine = context();
            if (engine.state !== 'running') {
                let timer;
                try {
                    await Promise.race([
                        engine.resume(),
                        new Promise((_, reject) => { timer = runtime.setTimeout(() => { const blocked = new Error('Audio activation required'); blocked.name = 'NotAllowedError'; reject(blocked); }, 800); })
                    ]);
                } finally { runtime.clearTimeout(timer); }
            }
            if (disposed || request !== playback || runtime.document.hidden) return;
            if (engine.state !== 'running') { const blocked = new Error('Audio activation required'); blocked.name = 'NotAllowedError'; throw blocked; }
            if (source) return;
            source = engine.createBufferSource();
            source.buffer = buffer; source.loop = true;
            source.connect(output(engine));
            startedAt = engine.currentTime;
            source.start(0, offset % buffer.duration);
            emit('playing');
        },
        pause,
        removeAttribute (name) { if (name === 'src') src = ''; },
        addEventListener (name, listener) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(listener); },
        removeEventListener (name, listener) { if (listeners.has(name)) listeners.get(name).delete(listener); },
        dispose () {
            disposed = true; generation += 1; pause();
            if (controller) controller.abort();
            buffer = null; listeners.clear();
            if (outputGain) { outputGain.disconnect(); outputGain = null; }
            if (compressor) { compressor.disconnect(); compressor = null; }
            if (engineRef && engineRef.removeEventListener) engineRef.removeEventListener('statechange', stateChanged);
            if (ownContext && ownContext.state !== 'closed') ownContext.close().catch(() => {});
        }
    };
    return player;
}
