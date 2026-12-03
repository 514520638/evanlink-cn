/**
 * [POS] 幸运签独立背景音乐及右上角开关，跨抽签阶段保持播放。
 * [INPUT] common/buffer-music (POS: Web Audio 循环播放器)、BGM CDN、声音图标及可见性事件。
 * [OUTPUT] BackgroundMusic: 循环播放、手动开关、手势解锁、后台暂停及卸载释放。
 */
import React, {
    useCallback, useEffect, useRef, useState
} from 'react';

import { createBufferMusic } from '../shared/buffer-music';
import ReportToolbarIcon from '../shared/ReportToolbarIcon';
import { musicAssets } from './resource-config';

export default function BackgroundMusic ({
    src, active, onReady, onLoadError, mediaRef, iconsReady = true, iconStates = {}, onMutedChange
}) {
    const activeRef = useRef(active);
    const sourceRef = useRef(src);
    const callbacks = useRef({ onReady, onLoadError });
    activeRef.current = active;
    sourceRef.current = src;
    callbacks.current = { onReady, onLoadError };
    const localAudioRef = useRef(null);
    const audioRef = mediaRef || localAudioRef;
    // Source RMS is ~10.7 dB below the annual-report opening BGM; tame amplified peaks.
    const enabled = useRef(true);
    const started = useRef(false);
    const resumePosition = useRef(null);
    const alive = useRef(false);
    const request = useRef(0);
    const busy = useRef(false);
    const failed = useRef(false);
    const [playing, setPlaying] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);

    const pause = useCallback(() => {
        request.current += 1;
        busy.current = false;
        if (audioRef.current) audioRef.current.pause();
        if (alive.current) {
            setPlaying(false);
            setPending(false);
        }
    }, []);

    const play = useCallback(async () => {
        const audio = audioRef.current;
        if (!audio || !alive.current || !activeRef.current || !sourceRef.current || !enabled.current || document.hidden || busy.current) return;
        const version = ++request.current;
        busy.current = true;
        failed.current = false;
        setError(false);
        setPending(true);
        try {
            if (audio.error) audio.load();
            await audio.play();
            if (!alive.current || version !== request.current) return;
            started.current = true;
            setPlaying(!audio.paused);
        } catch (err) {
            if (!alive.current || version !== request.current) return;
            setPlaying(false);
            if (err.name === 'NotAllowedError') {
                console.info('[幸运签音频] 等待播放权限', {
                    contextState: audio.contextState,
                    readyState: audio.readyState,
                    hidden: document.hidden,
                    focused: document.hasFocus(),
                    userActivated: Boolean(navigator.userActivation && navigator.userActivation.isActive)
                });
            }
            if (err.name !== 'NotAllowedError' && err.name !== 'AbortError') {
                failed.current = true;
                setError(true);
            }
        } finally {
            if (alive.current && version === request.current) {
                busy.current = false;
                setPending(false);
            }
        }
    }, []);

    useEffect(() => {
        audioRef.current = createBufferMusic({ gain: 3.4, compressPeaks: true });
        alive.current = true;
        const audio = audioRef.current;
        const gesture = (event) => {
            if (event.target.closest && event.target.closest('[data-lucky-sound]')) return;
            if (enabled.current && !failed.current) audio.unlock();
            if (enabled.current && !failed.current && audio.paused) play();
        };
        const suspend = () => {
            if (resumePosition.current === null) resumePosition.current = audio.currentTime;
            pause();
        };
        const restore = () => {
            if (document.hidden) return;
            if (resumePosition.current !== null && audio.readyState >= 1) {
                const position = resumePosition.current;
                try {
                    if (Math.abs(audio.currentTime - position) > 0.05) {
                        audio.currentTime = Number.isFinite(audio.duration) && audio.duration > 0
                            ? Math.min(position, Math.max(0, audio.duration - 0.01)) : position;
                    }
                    resumePosition.current = null;
                } catch (error) { /* 元数据尚未恢复时等下一次 loadedmetadata。 */ }
            }
            if (enabled.current && !failed.current) play();
        };
        const visibility = () => { if (document.hidden) suspend(); else restore(); };
        play();
        document.addEventListener('click', gesture, true);
        document.addEventListener('touchend', gesture, true);
        document.addEventListener('visibilitychange', visibility);
        window.addEventListener('pagehide', suspend);
        window.addEventListener('pageshow', restore);
        audio.addEventListener('loadedmetadata', restore);
        const contextRestored = () => {
            if (audio.contextState === 'running') restore();
        };
        audio.addEventListener('contextstatechange', contextRestored);
        const ready = () => {
            if (sourceRef.current && audio.currentSrc === sourceRef.current && callbacks.current.onReady) callbacks.current.onReady(sourceRef.current);
        };
        const startedPlaying = () => {
            if (!activeRef.current || !enabled.current || document.hidden) { pause(); return; }
            started.current = true;
            if (alive.current) setPlaying(true);
        };
        const stoppedPlaying = () => { if (alive.current) setPlaying(false); };
        const loadFailed = () => {
            if (!alive.current || document.hidden || !sourceRef.current || audio.currentSrc !== sourceRef.current) return;
            pause(); failed.current = true; setError(true);
            if (!activeRef.current && callbacks.current.onLoadError) callbacks.current.onLoadError(sourceRef.current);
        };
        audio.addEventListener('canplay', ready);
        audio.addEventListener('playing', startedPlaying);
        audio.addEventListener('pause', stoppedPlaying);
        audio.addEventListener('error', loadFailed);
        return () => {
            alive.current = false;
            request.current += 1;
            document.removeEventListener('click', gesture, true);
            document.removeEventListener('touchend', gesture, true);
            document.removeEventListener('visibilitychange', visibility);
            window.removeEventListener('pagehide', suspend);
            window.removeEventListener('pageshow', restore);
            audio.removeEventListener('loadedmetadata', restore);
            audio.removeEventListener('contextstatechange', contextRestored);
            audio.removeEventListener('canplay', ready);
            audio.removeEventListener('playing', startedPlaying);
            audio.removeEventListener('pause', stoppedPlaying);
            audio.removeEventListener('error', loadFailed);
            audio.dispose();
        };
    }, [play, pause]);

    useEffect(() => {
        failed.current = false;
        setError(false);
        if (audioRef.current) { audioRef.current.src = src || ''; audioRef.current.load(); }
    }, [src]);

    useEffect(() => {
        if (active) play();
        else pause();
    }, [active, play, pause]);

    const toggle = () => {
        if (enabled.current && (busy.current || !audioRef.current.paused)) {
            enabled.current = false;
            setSoundEnabled(false);
            if (onMutedChange) onMutedChange(true);
            pause();
        } else {
            enabled.current = true;
            setSoundEnabled(true);
            if (onMutedChange) onMutedChange(false);
            audioRef.current.unlock();
            play();
        }
    };

    const label = error ? '音乐加载失败，点击重试' : (pending ? '关闭声音' : (playing ? '关闭声音' : (soundEnabled ? '点击播放声音' : '开启声音')));
    return (
        <>
            <button
                className='lucky-draw__music'
                hidden={!active || !iconsReady}
                type='button'
                data-lucky-sound='true'
                data-html2canvas-ignore=''
                aria-label={label}
                title={label}
                aria-pressed={soundEnabled}
                aria-busy={pending}
                onClick={toggle}
            >
                {active && iconsReady && (
                    <ReportToolbarIcon
                        name={soundEnabled ? 'soundOn' : 'soundOff'}
                        src={soundEnabled ? musicAssets.on : musicAssets.off}
                        status={iconStates[soundEnabled ? 'soundOn' : 'soundOff']}
                    />
                )}
            </button>
        </>
    );
}
