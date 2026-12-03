/**
 * [POS] 幸运签活动入口：填写信息后退场并播放抽签视频。
 * [INPUT] React (POS: 状态与渲染)、useDemoPage (POS: 页面标题)、SchoolInput (POS: 本地学校搜索与选择)、useDemoDraw (POS: 演示资料与随机抽签)、
 *         DrawResult/result-data (POS: 签牌结果与素材配置)、活动素材与 style.scss (POS: 视觉呈现)。
 * [OUTPUT] LuckyDraw: 信息填写、退场动画、抽签视频与随机签牌结果。
 */
import React, {
    useEffect, useMemo, useRef, useState
} from 'react';
import useDemoPage from '../shared/useDemoPage';
import { useNavigate, useLocation } from 'react-router-dom';
import { useToolbarIcons } from '../shared/ReportToolbarIcon';
import SchoolInput from './SchoolInput';
import SmsCodeInput from './SmsCodeInput';
import BirthdayInput from './BirthdayInput';
import useDemoDraw from './useDemoDraw';
import DrawResult from './DrawResult';
import BackgroundMusic from './BackgroundMusic';
import usePageResources from './usePageResources';
import useLuckyViewport from './useLuckyViewport';
import useDrawVideoPlayback from './useDrawVideoPlayback';
import useDrawSound from './useDrawSound';
import {
    formAssets as assets, fieldIcons, homeImages, toolbarIcons
} from './resource-config';
import { resultAssets } from './result-data';
import './style.scss';

const fields = [
    {
        name: 'name', label: '姓名', placeholder: '请输入姓名', autoComplete: 'off', maxLength: 30
    },
    {
        name: 'birthday', label: '生日', placeholder: '请输入生日', type: 'date', autoComplete: 'bday'
    },
    {
        name: 'school', label: '目标学校', placeholder: '请输入目标学校', autoComplete: 'off', maxLength: 80
    },
    {
        name: 'phone', label: '手机号', placeholder: '演示手机号 13800000000', type: 'tel', autoComplete: 'off'
    }
];

export default function LuckyDraw () {
    useDemoPage('幸运签抽取');
    const { search, key } = useLocation();
    const shared = new URLSearchParams(search).has('sc');
    return <LuckyDrawPage key={key} entryKey={key} shared={shared} />;
}

function LuckyDrawPage({ entryKey, shared }) {
    const pageRef = useLuckyViewport();
    const iconResources = useToolbarIcons(toolbarIcons);
    useEffect(() => {
        document.documentElement.classList.add('lucky-draw-active');
        return () => document.documentElement.classList.remove('lucky-draw-active');
    }, []);

    const navigate = useNavigate();
    const visibleFields = shared ? fields : fields.filter(field => field.name !== 'phone');
    const initialImages = useMemo(() => homeImages(shared), [shared]);
    const resources = usePageResources(initialImages);
    const {
        values, setValues, restored, draw, smsSeconds, fillDemoCode
    } = useDemoDraw(entryKey);
    const [phase, setPhase] = useState('form');
    const [drawResult, setDrawResult] = useState(null);
    const [agreementAccepted, setAgreementAccepted] = useState(false);
    const [preparingDraw, setPreparingDraw] = useState('idle');
    const pendingResult = useRef(null);
    const sceneGeneration = useRef(0);
    const [artworkReady, setArtworkReady] = useState({ character: false, title: false });
    const videoRef = useRef(null);
    const musicRef = useRef(null);
    const [videoMuted, setVideoMuted] = useState(false);
    useDrawSound({ phase, videoRef, muted: videoMuted });
    const videoPlayback = useDrawVideoPlayback({
        phase, ready: resources.ready, src: resources.videoSrc, videoRef, muted: videoMuted, setPhase
    });
    const isForm = phase === 'form';
    const [restoreAttempt, setRestoreAttempt] = useState(0);
    const [restoreError, setRestoreError] = useState('');
    const restoring = restored && (phase !== 'ended' || drawResult !== restored);
    const pageVisible = resources.ready && !restoring;
    const formDisabled = !pageVisible || !isForm || preparingDraw !== 'idle';

    useEffect(() => () => { sceneGeneration.current += 1; }, []);

    useEffect(() => {
        if (phase !== 'exiting') return undefined;
        let timer;
        const sync = () => {
            window.clearTimeout(timer);
            if (document.hidden) return;
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            timer = window.setTimeout(() => { if (!document.hidden) setPhase('playing'); }, reducedMotion ? 0 : 400);
        };
        const hide = () => window.clearTimeout(timer);
        sync();
        document.addEventListener('visibilitychange', sync);
        window.addEventListener('pagehide', hide);
        window.addEventListener('pageshow', sync);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', sync);
            window.removeEventListener('pagehide', hide);
            window.removeEventListener('pageshow', sync);
        };
    }, [phase]);

    useEffect(() => {
        if (!restored) return undefined;
        let cancelled = false;
        setRestoreError('');
        resources.prepareResult(restored).then(() => {
            if (cancelled) return;
            setDrawResult(restored);
            setPhase('ended');
        }).catch(() => {
            if (!cancelled) setRestoreError('解签资源加载失败，请重试');
        });
        return () => { cancelled = true; };
    }, [restored, resources.prepareResult, restoreAttempt]);

    const prepareAnimation = async (result) => {
        const { current } = sceneGeneration;
        pendingResult.current = result;
        setPreparingDraw('loading');
        try {
            await resources.prepareDraw(result);
            if (current !== sceneGeneration.current) return;
            setDrawResult(result);
            setPreparingDraw('idle');
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
            setPhase('exiting');
        } catch (error) {
            if (current === sceneGeneration.current) setPreparingDraw('error');
        }
    };

    const drawFortune = (event) => {
        event.preventDefault();
        if (formDisabled) return;
        const result = draw();
        if (result) prepareAnimation(result);
    };

    return (
        <main
            className={`lucky-draw${shared ? ' lucky-draw--external' : ''}`}
            style={shared ? {
                '--lucky-external-background': phase === 'ended'
                    ? `linear-gradient(rgba(0,0,0,.58), rgba(0,0,0,.58)), url("${resultAssets.background}")`
                    : `url("${resultAssets.poster}")`
            } : undefined}
            ref={pageRef}
            onClickCapture={videoPlayback.unlockVideo}
        >
            <BackgroundMusic
                src={resources.musicSrc}
                active={pageVisible}
                iconsReady={iconResources.ready}
                iconStates={iconResources.state}
                onReady={resources.musicReady}
                onLoadError={resources.musicError}
                mediaRef={musicRef}
                onMutedChange={setVideoMuted}
            />
            {(!resources.ready || restoring) && (
                <section
                    className='lucky-draw__loading'
                    role='status'
                    aria-live='polite'
                >
                    <p>{resources.error || restoreError || (restoring ? '正在加载今日解签…' : '正在准备页面和音乐…')}</p>
                    {!resources.ready && !resources.error && (
                        <>
                            <progress
                                value={resources.completed}
                                max={resources.total}
                                aria-label='首页资源加载进度'
                            />
                            <span>资源已就绪 {resources.completed}/{resources.total}</span>
                        </>
                    )}
                    {restoreError && (
                        <button
                            type='button'
                            onClick={() => setRestoreAttempt(count => count + 1)}
                        >重新加载解签
                        </button>
                    )}
                    {resources.error && (
                        <button
                            type='button'
                            onClick={resources.retryHome}
                        >重新加载
                        </button>
                    )}

                </section>
            )}
            {pageVisible && (
                <div
                    className={`lucky-draw__stage${!shared ? ' lucky-draw__stage--compact' : ' lucky-draw__stage--shared'}${!isForm ? ' lucky-draw__stage--drawing' : ''}`}
                    data-phase={phase}
                    style={{ backgroundImage: `url(${phase === 'form' || phase === 'exiting' ? resultAssets.poster : resultAssets.background})` }}
                >
                    <div className='lucky-draw__stage-content'>
                    {phase !== 'ended' && (
                        <video
                            ref={videoRef}
                            className={`lucky-draw__video${phase !== 'form' && phase !== 'exiting' ? ' is-visible' : ''}`}
                            src={resources.videoSrc || undefined}
                            poster={resultAssets.poster}
                            preload={resources.videoSrc ? 'auto' : 'none'}
                            muted={videoMuted}
                            playsInline
                            webkit-playsinline='true'
                            x5-playsinline='true'
                            x5-video-player-type='h5-page'
                            disablePictureInPicture
                            onEnded={videoPlayback.onEnded}
                            onError={videoPlayback.onError}
                            aria-label='抽签视频'
                        />
                    )}
                    <canvas
                        ref={videoPlayback.frameRef}
                        className={`lucky-draw__retained-frame${videoPlayback.holdingFrame ? ' is-visible' : ''}`}
                        aria-hidden='true'
                    />
                    <div className='lucky-draw__canvas'>
                        <div
                            className='lucky-draw__character'
                            aria-hidden='true'
                        >
                            <img
                                className={`lucky-draw__character-art${artworkReady.character ? ' is-ready' : ''}`}
                                src={assets.character}
                                alt=''
                                onLoad={() => setArtworkReady(ready => ({ ...ready, character: true }))}
                            />
                        </div>
                        <h1
                            className='lucky-draw__title'
                            aria-hidden={!isForm}
                        >
                            <img
                                className={`lucky-draw__title-art${artworkReady.title ? ' is-ready' : ''}`}
                                src={assets.title}
                                alt='四方学神到，抽考运签，马上岸'
                                onLoad={() => setArtworkReady(ready => ({ ...ready, title: true }))}
                            />
                        </h1>
                        <form
                            className='lucky-draw__form'
                            onSubmit={drawFortune}
                            aria-hidden={!isForm}
                        >
                            <img
                                className='lucky-draw__panel'
                                src={shared ? assets.panel : assets.schoolPanel}
                                alt=''
                            />
                            <h2 className='lucky-draw__label'>
                                <img
                                    src={assets.label}
                                    alt='我的信息档案'
                                />
                            </h2>
                            <div className='lucky-draw__fields'>
                                {visibleFields.map(field => (field.name === 'school' ? (
                                    <SchoolInput
                                        key={field.name}
                                        value={values.school}
                                        icon={fieldIcons.school}
                                        disabled={formDisabled}
                                        onChange={school => setValues(previous => ({ ...previous, school }))}
                                    />
                                ) : field.name === 'birthday' ? (
                                    <BirthdayInput
                                        key={field.name}
                                        value={values.birthday}
                                        icon={fieldIcons.birthday}
                                        disabled={formDisabled}
                                        onChange={birthday => setValues(previous => ({ ...previous, birthday }))}
                                    />
                                ) : (
                                    <label
                                        className='lucky-draw__field'
                                        key={field.name}
                                    >
                                        <img
                                            className='lucky-draw__icon'
                                            src={fieldIcons[field.name]}
                                            alt=''
                                        />
                                        <span className='lucky-draw__sr-only'>{field.label}</span>
                                        <input
                                            name={field.name}
                                            type={field.type || 'text'}
                                            placeholder={field.placeholder}
                                            autoComplete={field.autoComplete}
                                            maxLength={field.maxLength}
                                            value={values[field.name]}
                                            disabled={formDisabled}
                                            onChange={(event) => {
                                                const { value } = event.target;
                                                setValues(previous => ({ ...previous, [field.name]: value }));
                                            }}
                                        />
                                    </label>
                                )))}
                                {shared && (
                                    <SmsCodeInput
                                        value={values.verifyCode}
                                        onChange={verifyCode => setValues(previous => ({ ...previous, verifyCode }))}
                                        onSend={fillDemoCode}
                                        seconds={smsSeconds}
                                        disabled={formDisabled}
                                    />
                                )}
                            </div>
                            <button
                                className='lucky-draw__submit'
                                type='submit'
                                aria-label='立即抽签'
                                aria-busy={preparingDraw === 'loading'}
                                disabled={formDisabled}
                            >
                                <img
                                    src={assets.button}
                                    alt=''
                                />
                            </button>
                            {shared && (
                                <div className='lucky-draw__agreement'>
                                    <label>
                                        <input
                                            type='checkbox'
                                            checked={agreementAccepted}
                                            disabled={formDisabled}
                                            onChange={event => setAgreementAccepted(event.target.checked)}
                                        />
                                        <span>同意使用您输入的信息抽取考运签，</span>
                                    </label>
                                    <a
                                        href='https://www.xdf.cn/zhuanti/privacy-pc/index.html'
                                        target='_blank'
                                        rel='noopener noreferrer'
                                    >查看《授权协议》
                                    </a>
                                </div>
                            )}
                        </form>
                    </div>
                    {isForm && preparingDraw !== 'idle' && (
                        <div
                            className='lucky-draw__request-status'
                            role='status'
                            aria-live='polite'
                        >
                            {preparingDraw === 'loading' ? '正在准备签牌…' : '签牌资源加载失败，请重试'}
                            {preparingDraw === 'error' && (
                                <button
                                    type='button'
                                    onClick={() => prepareAnimation(pendingResult.current)}
                                >重新加载签牌
                                </button>
                            )}
                        </div>
                    )}
                    {drawResult && (
                        <DrawResult
                            result={drawResult}
                            initiallyInterpreted={Boolean(restored)}
                            visible={phase === 'ended'}
                            showGift={!shared}
                            onClaimGift={() => navigate('/demo/lucky-draw/gift')}
                        />
                    )}
                    {phase === 'error' && (
                        <div
                            className='lucky-draw__playback-error'
                            role='alert'
                        >
                            <p>视频暂时无法播放，请重试</p>
                            <button
                                type='button'
                                onClick={() => setPhase('playing')}
                            >重新播放
                            </button>
                        </div>
                    )}
                    </div>
                </div>
            )}
        </main>
    );
}
