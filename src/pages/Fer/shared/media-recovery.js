/**
 * [POS] 视频前后台切换的播放进度与原生画面恢复。
 * [INPUT] 原生 video、页面可见性与生命周期事件、调用方状态同步回调。
 * [OUTPUT] createMediaRecovery：记住进度，恢复 seek 后再显示/续播，完成态不重播。
 */
export function createMediaRecovery ({ video, runtime = window, onSuspend, onRestore }) {
    let lastTime = 0;
    let ended = false;
    let wasPlaying = false;
    let suspended = false;
    let restoring = false;
    let disposed = false;
    let seekRequested = false;
    let paintPending = false;
    let frame = null;
    let timer = null;
    const source = () => video.currentSrc || video.src;
    let retainedSource = source();
    const clearPending = () => {
        if (frame !== null) runtime.cancelAnimationFrame(frame);
        if (timer !== null) runtime.clearTimeout(timer);
        frame = null; timer = null; paintPending = false;
    };
    const remember = () => {
        if (suspended || runtime.document.hidden) return;
        if (Number.isFinite(video.currentTime)) lastTime = Math.max(lastTime, video.currentTime);
        if (source()) retainedSource = source();
    };
    const playing = () => { if (!suspended) { wasPlaying = true; remember(); } };
    const finishVideo = () => { if (!suspended) { remember(); ended = true; wasPlaying = false; } };
    const suspend = () => {
        if (disposed) return;
        if (suspended) {
            if (restoring) { clearPending(); restoring = false; seekRequested = false; }
            return;
        }
        clearPending();
        if (Number.isFinite(video.currentTime)) lastTime = Math.max(lastTime, video.currentTime);
        if (source()) retainedSource = source();
        ended = ended || video.ended;
        wasPlaying = wasPlaying || (!video.paused && !video.ended);
        suspended = true;
        restoring = false;
        seekRequested = false;
        onSuspend();
        video.pause();
    };
    const finishRestore = () => {
        if (disposed || !restoring || paintPending || video.seeking || video.readyState < 2 || runtime.document.hidden) return;
        paintPending = true;
        // seeked 后给 WebKit 两次绘制机会，再移除保留帧，防止首帧闪回。
        frame = runtime.requestAnimationFrame(() => {
            frame = runtime.requestAnimationFrame(() => {
                frame = null;
                if (disposed || !restoring || runtime.document.hidden) { paintPending = false; return; }
                suspended = false; restoring = false; paintPending = false;
                if (timer !== null) runtime.clearTimeout(timer);
                timer = null;
                onRestore({ time: lastTime, ended, shouldResume: wasPlaying && !ended });
            });
        });
    };
    const restoreFrame = () => {
        if (disposed || !restoring || runtime.document.hidden || video.readyState < 1) return;
        if (!seekRequested) {
            const limit = Number.isFinite(video.duration) && video.duration > 0 ? Math.max(0, video.duration - 0.04) : lastTime;
            const target = Math.max(0, Math.min(lastTime, limit));
            try { seekRequested = true; video.currentTime = target; }
            catch (error) { seekRequested = false; return; }
            timer = runtime.setTimeout(finishRestore, 250);
        }
        finishRestore();
    };
    const restore = () => {
        if (disposed || !suspended || restoring || runtime.document.hidden) return;
        restoring = true;
        if (!source() && retainedSource) video.src = retainedSource;
        if (source() && (video.error || video.readyState === 0)) video.load();
        restoreFrame();
    };
    const visibility = () => { if (runtime.document.hidden) suspend(); else restore(); };
    video.addEventListener('timeupdate', remember);
    video.addEventListener('playing', playing);
    video.addEventListener('ended', finishVideo);
    video.addEventListener('loadedmetadata', restoreFrame);
    video.addEventListener('canplay', restoreFrame);
    video.addEventListener('seeked', finishRestore);
    runtime.document.addEventListener('visibilitychange', visibility);
    runtime.addEventListener('pagehide', suspend);
    runtime.addEventListener('pageshow', restore);
    if (runtime.document.hidden) suspend();
    return {
        get suspended () { return suspended; },
        reset () { lastTime = 0; ended = false; wasPlaying = false; retainedSource = source(); },
        dispose () {
            disposed = true; clearPending();
            video.removeEventListener('timeupdate', remember);
            video.removeEventListener('playing', playing);
            video.removeEventListener('ended', finishVideo);
            video.removeEventListener('loadedmetadata', restoreFrame);
            video.removeEventListener('canplay', restoreFrame);
            video.removeEventListener('seeked', finishRestore);
            runtime.document.removeEventListener('visibilitychange', visibility);
            runtime.removeEventListener('pagehide', suspend);
            runtime.removeEventListener('pageshow', restore);
        }
    };
}
