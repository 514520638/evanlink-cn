/**
 * [POS] 首页图片/音乐下载门禁、播放就绪记录、后台限流预加载及抽签资源重试。
 * [INPUT] resource-loader (POS: 缓存队列)、resource-config (POS: 分级资源清单)。
 * [OUTPUT] usePageResources: 首页状态、音乐/视频 Blob、后续场景准备。
 */
import {
    useCallback, useEffect, useRef, useState
} from 'react';
import createResourceLoader from './resource-loader';
import { musicAssets, resultImages, backgroundImages } from './resource-config';
import { resultAssets } from './result-data';

export default function usePageResources (images) {
    const loader = useRef(null);
    const alive = useRef(true);
    const decodedMusic = useRef('');
    const [attempt, setAttempt] = useState(0);
    const [home, setHome] = useState({
        images: null, loaded: 0, musicSrc: '', musicReady: false, error: ''
    });
    const [videoSrc, setVideoSrc] = useState('');
    const ready = home.images === images && home.loaded === images.length && Boolean(home.musicSrc) && !home.error;

    useEffect(() => {
        loader.current = createResourceLoader();
        alive.current = true;
        return () => { alive.current = false; loader.current.dispose(); };
    }, []);

    useEffect(() => {
        let cancelled = false;
        setHome({
            images, loaded: 0, musicSrc: '', musicReady: false, error: ''
        });
        // Queue music first; a second lane decodes homepage images in parallel.
        loader.current.media(musicAssets.url, 0).then((url) => {
            if (!cancelled) setHome(previous => ({ ...previous, musicSrc: url, musicReady: decodedMusic.current === url }));
        }).catch(() => { if (!cancelled) setHome(previous => ({ ...previous, error: '背景音乐加载失败，请重试' })); });
        images.forEach((url) => {
            loader.current.image(url, 0).then(() => {
                if (!cancelled) setHome(previous => ({ ...previous, loaded: previous.loaded + 1 }));
            }).catch(() => { if (!cancelled) setHome(previous => ({ ...previous, error: '首页图片加载失败，请重试' })); });
        });
        return () => { cancelled = true; };
    }, [images, attempt]);

    const musicReady = useCallback((url) => {
        if (!alive.current || !url) return;
        decodedMusic.current = url;
        setHome(previous => (previous.musicSrc === url ? { ...previous, musicReady: true } : previous));
    }, []);
    const musicError = useCallback((url) => {
        if (!alive.current || !url) return;
        setHome(previous => (previous.musicSrc === url ? { ...previous, error: '背景音乐准备失败，请重试', musicReady: false } : previous));
    }, []);

    const retryHome = () => {
        if (home.error.startsWith('背景音乐')) {
            decodedMusic.current = '';
            setHome(previous => ({ ...previous, musicSrc: '', musicReady: false }));
            loader.current.invalidateMedia(musicAssets.url);
        }
        setAttempt(value => value + 1);
    };

    useEffect(() => {
        if (!ready) return undefined;
        const preload = () => {
            loader.current.media(resultAssets.video, 2).then((url) => { if (alive.current) setVideoSrc(url); }).catch(() => {});
            backgroundImages.forEach(url => loader.current.image(url, 2).catch(() => {}));
        };
        const idle = typeof window.requestIdleCallback === 'function';
        const token = idle ? window.requestIdleCallback(preload, { timeout: 1500 }) : window.setTimeout(preload, 350);
        return () => { if (idle) window.cancelIdleCallback(token); else window.clearTimeout(token); };
    }, [ready]);

    const prepareResult = useCallback(async (result) => {
        await Promise.all(resultImages(result).map(url => loader.current.image(url, 0)));
    }, []);

    const prepareDraw = useCallback(async (result) => {
        const video = loader.current.media(resultAssets.video, 0).then((url) => {
            if (alive.current) setVideoSrc(url);
        });
        await Promise.all([video, ...resultImages(result).map(url => loader.current.image(url, 0))]);
    }, []);

    return {
        ready,
        musicSrc: home.images === images ? home.musicSrc : '',
        videoSrc,
        error: home.images === images ? home.error : '',
        completed: home.images === images ? home.loaded + Number(Boolean(home.musicSrc)) : 0,
        total: images.length + 1,
        musicReady,
        musicError,
        retryHome,
        prepareDraw,
        prepareResult
    };
}
