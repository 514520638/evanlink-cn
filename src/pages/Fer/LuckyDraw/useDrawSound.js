/** [POS] 抽签音效。 [INPUT] 视频状态、声音开关。 [OUTPUT] 跟随视频播放/暂停的独立音轨。 */
import { useEffect, useRef } from 'react';

const soundUrl = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/26/671e189b841845c8b7d6d976ed190bd6.mp3';

export default function useDrawSound ({ phase, videoRef, muted }) {
    const audioRef = useRef(null);
    const mutedRef = useRef(muted);
    mutedRef.current = muted;

    useEffect(() => {
        const audio = new Audio(soundUrl);
        audio.preload = 'auto';
        audioRef.current = audio;
        audio.load();
        return () => {
            audioRef.current = null;
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
        };
    }, []);

    useEffect(() => {
        if (audioRef.current) audioRef.current.muted = muted;
    }, [muted]);

    useEffect(() => {
        const audio = audioRef.current;
        const video = videoRef.current;
        if (!audio || !video || phase !== 'playing') return undefined;
        let disposed = false;
        let pending = false;
        const sync = () => {
            if (audio.readyState < 1) return;
            const time = Number.isFinite(audio.duration) ? Math.min(video.currentTime, audio.duration) : video.currentTime;
            if (Math.abs(audio.currentTime - time) > 0.3) audio.currentTime = time;
            audio.playbackRate = video.playbackRate;
        };
        const pause = () => audio.pause();
        const play = () => {
            if (disposed || pending || document.hidden || video.paused || video.ended) return;
            sync();
            if (Number.isFinite(audio.duration) && video.currentTime >= audio.duration) return;
            audio.muted = mutedRef.current;
            pending = true;
            Promise.resolve(audio.play()).then(() => {
                if (disposed || document.hidden || video.paused || video.ended) audio.pause();
            }).catch(() => {
                // Some WebViews require another gesture; sound failure must not stop the draw.
            }).finally(() => { pending = false; });
        };
        const visibility = () => { if (document.hidden) pause(); else play(); };
        video.addEventListener('playing', play);
        video.addEventListener('pause', pause);
        video.addEventListener('waiting', pause);
        video.addEventListener('ended', pause);
        video.addEventListener('timeupdate', sync);
        audio.addEventListener('canplay', play);
        document.addEventListener('click', play, true);
        document.addEventListener('visibilitychange', visibility);
        play();
        return () => {
            disposed = true;
            pause();
            video.removeEventListener('playing', play);
            video.removeEventListener('pause', pause);
            video.removeEventListener('waiting', pause);
            video.removeEventListener('ended', pause);
            video.removeEventListener('timeupdate', sync);
            audio.removeEventListener('canplay', play);
            document.removeEventListener('click', play, true);
            document.removeEventListener('visibilitychange', visibility);
        };
    }, [phase, videoRef]);
}
