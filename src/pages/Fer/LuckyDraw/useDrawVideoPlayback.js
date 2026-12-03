/**
 * [POS] 抽签视频前后台恢复及自动播放限制处理。
 * [INPUT] common/media-recovery（保存进度、seek 恢复）、父级抽签阶段与缓存视频。
 * [OUTPUT] 保留帧画布状态、视频结束/错误处理；不发起抽签请求。
 */
import { useEffect, useRef, useState } from 'react';
import { createMediaRecovery } from '../shared/media-recovery';

export default function useDrawVideoPlayback ({ phase, ready, src, videoRef, muted, setPhase }) {
    const frameRef = useRef(null);
    const recoveryRef = useRef(null);
    const phaseRef = useRef(phase);
    phaseRef.current = phase;
    const mutedRef = useRef(muted);
    mutedRef.current = muted;
    const [holdingFrame, setHoldingFrame] = useState(false);
    useEffect(() => {
        if (phase !== 'playing' || !ready || !src || !videoRef.current) return undefined;
        const video = videoRef.current;
        let cancelled = false;
        let attempt = 0;
        let recovery;
        const play = async () => {
            if (cancelled || document.hidden || (recovery && recovery.suspended)) return;
            const version = ++attempt;
            const valid = () => !cancelled && phaseRef.current === 'playing' && version === attempt && !document.hidden && !(recovery && recovery.suspended);
            try {
                if (video.error) video.load();
                video.muted = mutedRef.current;
                video.defaultMuted = video.muted;
                try { await video.play(); }
                catch (error) {
                    if (!valid()) return;
                    if (error.name !== 'NotAllowedError' || mutedRef.current) throw error;
                    video.muted = true;
                    video.defaultMuted = true;
                    await video.play();
                }
                if (valid()) setHoldingFrame(false);
            } catch (error) {
                if (valid()) { setHoldingFrame(false); setPhase('error'); }
            }
        };
        recovery = createMediaRecovery({
            video,
            onSuspend: () => {
                attempt += 1;
                const canvas = frameRef.current;
                if (!canvas || video.readyState < 2 || !video.videoWidth) return;
                try {
                    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
                    canvas.getContext('2d').drawImage(video, 0, 0);
                    setHoldingFrame(true);
                } catch (error) { /* 无法保存帧时仍按记录进度恢复视频。 */ }
            },
            onRestore: ({ ended }) => {
                if (cancelled) return;
                setHoldingFrame(false);
                if (ended) setPhase('ended');
                else play();
            }
        });
        recoveryRef.current = recovery;
        play();
        return () => {
            cancelled = true; attempt += 1;
            recovery.dispose();
            if (recoveryRef.current === recovery) recoveryRef.current = null;
            video.pause();
        };
    }, [phase, ready, src, setPhase, videoRef]);
    return {
        frameRef,
        holdingFrame: phase === 'playing' && holdingFrame,
        onEnded () {
            if (phaseRef.current !== 'playing' || document.hidden || (recoveryRef.current && recoveryRef.current.suspended)) return;
            setHoldingFrame(false);
            setPhase('ended');
        },
        onError () {
            if (phase === 'form' || document.hidden || (recoveryRef.current && recoveryRef.current.suspended)) return;
            setHoldingFrame(false);
            setPhase('error');
        },
        unlockVideo () {
            if (!mutedRef.current && videoRef.current) {
                videoRef.current.muted = false;
                videoRef.current.defaultMuted = false;
            }
        }
    };
}
