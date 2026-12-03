/**
 * [POS] 独立 H5 签牌结果页，替代视频末帧并支持红金双面翻转。
 * [INPUT] result-data (POS: 签文与素材配置)、父页面 (POS: 抽取结果与播放状态)、
 *         SharePanel (POS: 通用分享面板业务适配)。
 * [OUTPUT] DrawResult: 红签渐显、对应学神解签、底部入场、双面翻转与好友分享。
 */
import React, {
    useCallback, useEffect, useRef, useState
} from 'react';
import SharePanel from './SharePanel';
import useFitReadingText from './useFitReadingText';
import { resultAssets, scholarPortraits } from './result-data';
import {
    resolveShareLink, createSharePoster
} from './share';

const sharedResults = new WeakSet();

export default function DrawResult ({
    result, visible, showGift, onClaimGift, initiallyInterpreted = false
}) {
    const [turn, setTurn] = useState({ flipped: initiallyInterpreted, phase: 'idle' });
    const { flipped, phase: turnPhase } = turn;
    const [entranceComplete, setEntranceComplete] = useState(initiallyInterpreted);
    const [handoffComplete, setHandoffComplete] = useState(initiallyInterpreted);
    const [shareOpen, setShareOpen] = useState(false);
    const [hasShared, setHasShared] = useState(() => sharedResults.has(result));
    const [giftImageReady, setGiftImageReady] = useState(false);
    const giftVisible = showGift && giftImageReady && hasShared;

    useEffect(() => {
        if (!showGift) return undefined;
        let cancelled = false;
        const image = new Image();
        image.onload = async () => {
            try {
                if (typeof image.decode === 'function') await image.decode();
                if (!cancelled) setGiftImageReady(true);
            } catch (error) { /* Keep the single button until the artwork is usable. */ }
        };
        image.src = resultAssets.gift;
        return () => { cancelled = true; image.onload = null; };
    }, [showGift]);
    const posterCache = useRef(null);
    const sceneRef = useRef(null);
    const reading = { verse: result.fortune.content, meaning: result.fortune.interpretation };
    const readingRef = useFitReadingText(visible, reading.verse, reading.meaning);

    useEffect(() => {
        if (!visible || handoffComplete) return undefined;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timer = window.setTimeout(() => setHandoffComplete(true), reduced ? 0 : 180);
        return () => window.clearTimeout(timer);
    }, [visible, handoffComplete]);

    useEffect(() => {
        if (!visible || entranceComplete) return undefined;
        const timer = window.setTimeout(() => setEntranceComplete(true), 600);
        return () => window.clearTimeout(timer);
    }, [visible, entranceComplete]);

    useEffect(() => {
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const settle = () => {
            if (!preference.matches) return;
            setTurn(previous => ({ flipped: previous.phase === 'out' ? true : previous.flipped, phase: 'idle' }));
        };
        if (preference.addEventListener) preference.addEventListener('change', settle);
        else preference.addListener(settle);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', settle);
            else preference.removeListener(settle);
        };
    }, []);

    // Some mobile WebViews omit animationend after interruption; never leave the card locked.
    useEffect(() => {
        if (turnPhase === 'idle') return undefined;
        const phase = turnPhase;
        const timer = window.setTimeout(() => {
            setTurn((previous) => {
                if (previous.phase !== phase) return previous;
                return phase === 'out'
                    ? { flipped: true, phase: 'in' }
                    : { ...previous, phase: 'idle' };
            });
        }, 420);
        return () => window.clearTimeout(timer);
    }, [turnPhase]);

    const finishTurn = (event) => {
        if (event.target !== event.currentTarget) return;
        if (event.animationName === 'lucky-card-out') {
            setTurn(previous => (previous.phase === 'out' ? { flipped: true, phase: 'in' } : previous));
        } else if (event.animationName === 'lucky-card-in') {
            setTurn(previous => ({ ...previous, phase: 'idle' }));
        }
    };

    const flip = (event) => {
        if (!handoffComplete || flipped || turnPhase !== 'idle') return;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // A single light tap, directly inside the user's gesture. Never block the flip.
        if (!reducedMotion && event.detail > 0 && typeof navigator.vibrate === 'function') {
            try { navigator.vibrate(20); } catch (error) { /* Unsupported or restricted WebView. */ }
        }
        setEntranceComplete(true);
        if (reducedMotion) {
            setTurn({ flipped: true, phase: 'idle' });
        } else {
            setTurn(previous => ({ ...previous, phase: 'out' }));
        }
    };

    const shareLink = resolveShareLink(window.location.href);

    const getSharePoster = useCallback((url) => {
        if (!posterCache.current || posterCache.current.url !== url || posterCache.current.result !== result) {
            const promise = createSharePoster(result, url).then(image => {
                sharedResults.add(result);
                setHasShared(true);
                return image;
            }).catch((error) => {
                if (posterCache.current && posterCache.current.promise === promise) posterCache.current = null;
                throw error;
            });
            posterCache.current = { url, result, promise };
        }
        return posterCache.current.promise;
    }, [result]);

    return (
        <section
            className={`lucky-draw__result${flipped ? ' lucky-draw__result--interpreted' : ''}${visible && !entranceComplete ? ' is-revealing' : ''}`}
            ref={sceneRef}
            hidden={!visible}
            aria-label='你的幸运签'
        >
            <img
                className='lucky-draw__result-background'
                src={resultAssets.background}
                alt=''
            />
            <div
                className='lucky-draw__result-shade'
                aria-hidden='true'
            />
            <div
                className='lucky-draw__scene-surround'
                aria-hidden='true'
            >
                {['top', 'left', 'right', 'bottom'].map(side => (
                    <span
                        key={side}
                        className={`lucky-draw__scene-slice lucky-draw__scene-slice--${side}`}
                    >
                        <img
                            src={resultAssets.transitionFrame}
                            alt=''
                        />
                    </span>
                ))}
            </div>
            <button
                className={`lucky-draw__result-card${flipped ? ' is-flipped' : ''}${turnPhase !== 'idle' ? ` is-turning-${turnPhase}` : ''}`}
                data-turn-phase={turnPhase}
                type='button'
                disabled={!visible || flipped}
                aria-disabled={!handoffComplete || flipped}
                aria-busy={turnPhase !== 'idle'}
                aria-pressed={flipped}
                aria-label={flipped ? `${result.scholar.name}为你解签：${result.fortune.title}。已解签` : `${result.scholar.name}，${result.fortune.title}，上上签，点击翻至金签`}
                onClick={flip}
            >
                <span
                    className='lucky-draw__card-turner'
                    onAnimationEnd={finishTurn}
                >
                    <span
                        className='lucky-draw__card-face lucky-draw__card-face--front'
                        aria-hidden='true'
                    >
                        <img
                            className='lucky-draw__card-art'
                            src={resultAssets.redCard}
                            alt=''
                        />
                        <img
                            className='lucky-draw__result-scholar'
                            src={result.scholar.image}
                            alt=''
                        />
                        <img
                            className='lucky-draw__result-rank'
                            src={resultAssets.rank}
                            alt=''
                        />
                        <span className='lucky-draw__result-title'>
                            {result.fortune.image ? (
                                <img
                                    src={result.fortune.image}
                                    alt=''
                                />
                            ) : (
                                <span className={`lucky-draw__result-title-text${result.fortune.title.length > 4 ? ' is-long' : ''}`}>
                                    {result.fortune.title}
                                </span>
                            )}
                        </span>
                        <span className='lucky-draw__result-verse'>
                            点击翻转抽签<br />查看您的解签
                        </span>
                        <span
                            className='lucky-draw__flip-hint'
                            aria-hidden='true'
                        >
                            <img
                                className='lucky-draw__flip-hint-art'
                                src={resultAssets.flipHint}
                                alt=''
                            />
                        </span>
                    </span>
                    <span
                        className='lucky-draw__card-face lucky-draw__card-face--back'
                        aria-hidden='true'
                    >
                        <img
                            className='lucky-draw__card-art'
                            src={resultAssets.goldCard}
                            alt=''
                        />
                        <img
                            className='lucky-draw__reading-corners'
                            src={resultAssets.readingCorners}
                            alt=''
                        />
                        <img
                            className='lucky-draw__reading-scholar'
                            src={result.scholar.readingImage}
                            alt=''
                        />
                        <span className='lucky-draw__reading-title'>{result.fortune.title}</span>
                        <span
                            className='lucky-draw__reading-copy'
                            ref={readingRef}
                        >
                            <span>签文：{reading.verse}</span>
                            <span>解曰：{reading.meaning}</span>
                        </span>
                    </span>
                </span>
            </button>
            <p
                className='lucky-draw__sr-only'
                role='status'
            >
                {visible ? `${result.fortune.title}，${result.fortune.content}当前为${flipped ? '金色背面' : '红色正面'}` : ''}
            </p>
            {flipped && (
                <>
                    <img
                        className='lucky-draw__reading-clouds'
                        src={resultAssets.interpretationClouds}
                        alt=''
                    />
                    {scholarPortraits.map(scholar => (
                        <img
                            key={scholar.color}
                            className={`lucky-draw__reading-figure lucky-draw__reading-figure--${scholar.color}`}
                            src={scholar.interpretationImage}
                            alt=''
                        />
                    ))}
                    <div
                        className={`lucky-draw__result-actions${giftVisible ? ' lucky-draw__result-actions--dual' : ''}`}
                        data-html2canvas-ignore=''
                    >
                        <button
                            className='lucky-draw__share'
                            type='button'
                            onClick={() => {
                                if (shareOpen || turnPhase !== 'idle') return;
                                setShareOpen(true);
                            }}
                            disabled={turnPhase !== 'idle'}
                            aria-label='分享给好友'
                        >
                            <img
                                src={resultAssets.share}
                                alt=''
                            />
                        </button>
                        {showGift && (
                            <button
                                className='lucky-draw__share lucky-draw__gift'
                                type='button'
                                onClick={() => {
                                    if (!giftVisible || !onClaimGift) return;
                                    onClaimGift();
                                }}
                                disabled={!giftVisible || !onClaimGift}
                                aria-hidden={!giftVisible}
                                tabIndex={giftVisible ? 0 : -1}
                                aria-label='领取好礼'
                            >
                                <img
                                    src={resultAssets.gift}
                                    alt=''
                                />
                            </button>
                        )}
                    </div>
                    <p className='lucky-draw__disclaimer'>*说明：本系列签文为传统文化鼓励形式，旨在传递积极心态，不代表任何关于考试结果的承诺。</p>
                    <span className='lucky-draw__sr-only'>好运常在。签文：{reading.verse} 解曰：{reading.meaning}</span>
                </>
            )}
            <div
                className={`lucky-draw__front-decoration${flipped || turnPhase === 'out' ? ' is-leaving' : ''}`}
                aria-hidden='true'
            >
                <img
                    className='lucky-draw__result-clouds'
                    src={resultAssets.clouds}
                    alt=''
                />
                <img
                    className='lucky-draw__result-mascot'
                    src={resultAssets.mascot}
                    alt=''
                />
            </div>
            {!handoffComplete && (
                <img
                    className='lucky-draw__handoff-frame'
                    src={resultAssets.transitionFrame}
                    alt=''
                    aria-hidden='true'
                    data-html2canvas-ignore=''
                />
            )}
            {shareOpen && (
                <SharePanel
                    result={result}
                    link={shareLink}
                    getPoster={getSharePoster}
                    onClose={() => setShareOpen(false)}
                />
            )}
        </section>
    );
}
