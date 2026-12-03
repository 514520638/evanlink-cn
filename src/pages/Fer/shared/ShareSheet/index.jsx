/**
 * [POS] 通用底部分享面板，仅负责视觉、焦点和关闭交互，不绑定业务接口。
 * [INPUT] actions/onAction (POS: 业务动作)、busyKey/message/children (POS: 状态和扩展内容)。
 * [OUTPUT] ShareSheet: 微信好友、朋友圈、复制链接、生成海报的可复用弹层。
 */
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './style.module.scss';
import icons from './icons';
import useShareLayout from './useShareLayout';

export const DEFAULT_SHARE_ACTIONS = [
    {
        key: 'wechat', label: '微信好友', icon: 'wechat', color: '#29c579'
    },
    {
        key: 'moments', label: '微信朋友圈', icon: 'moments', color: '#91d500'
    },
    {
        key: 'copy', label: '复制链接', icon: 'copy', color: '#2d94ff'
    },
    {
        key: 'poster', label: '生成海报', icon: 'poster', color: '#ff9629'
    }
];
let nextId = 0;

function ActionIcon ({ type, src }) {
    return (
        <img
            className={styles.iconImage}
            src={src || icons[type] || icons.copy}
            alt=''
            draggable={false}
        />
    );
}

export default function ShareSheet ({
    open, onClose, onAction, busyKey = '', message = '', title = '分享当前图片到', actions = DEFAULT_SHARE_ACTIONS, preview = '', posterMode = false, previewOnly = false, onPreviewClick, panelMaxWidth, panelAspectRatio, children
}) {
    const isPoster = Boolean(preview) || posterMode;
    const panel = useRef(null);
    const overlay = useRef(null);
    useShareLayout({
        open, overlay, panel, panelMaxWidth, panelAspectRatio, previewOnly, isPoster
    });
    const close = useRef(onClose);
    close.current = onClose;
    const titleId = useRef(null);
    if (!titleId.current) titleId.current = `share-sheet-title-${++nextId}`;

    useEffect(() => {
        if (open && panel.current) panel.current.focus();
    }, [open, Boolean(preview)]);

    useEffect(() => {
        if (!open) return undefined;
        const previous = document.activeElement;
        const oldBody = document.body.style.overflow;
        const oldHtml = document.documentElement.style.overflow;
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        panel.current.focus();
        const keyDown = (event) => {
            if (event.key === 'Escape') { event.preventDefault(); close.current(); return; }
            if (event.key !== 'Tab') return;
            const nodes = [...panel.current.parentElement.querySelectorAll('button:not(:disabled),a[href],textarea,input:not(:disabled),[tabindex="0"]')];
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            if (!panel.current.parentElement.contains(document.activeElement) || document.activeElement === panel.current) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault(); last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault(); first.focus();
            }
        };
        document.addEventListener('keydown', keyDown);
        return () => {
            document.removeEventListener('keydown', keyDown);
            document.body.style.overflow = oldBody;
            document.documentElement.style.overflow = oldHtml;
            if (previous && previous.isConnected && previous.focus) previous.focus();
        };
    }, [open]);

    if (!open) return null;
    return createPortal(
        <div
            ref={overlay}
            className={`${styles.overlay}${isPoster ? ` ${styles.posterMode}` : ''}${previewOnly ? ` ${styles.previewOnly}` : ''}`}
            onClick={(event) => { if (event.target === event.currentTarget) close.current(); }}
            data-html2canvas-ignore=''
        >
            {isPoster && (
                <div className={styles.previewArea}>
                    {preview && (
                        <img
                            className={styles.preview}
                            src={preview}
                            alt={onPreviewClick ? '分享海报，点击调用系统分享，长按保存' : '分享海报，可长按保存'}
                            onClick={onPreviewClick}
                            role={onPreviewClick ? 'button' : undefined}
                            tabIndex={onPreviewClick ? 0 : undefined}
                            onKeyDown={onPreviewClick ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPreviewClick(); } } : undefined}
                            id={`${titleId.current}-preview`}
                        />
                    )}
                    {previewOnly && (
                        <button
                            type='button'
                            className={`${styles.close} ${styles.previewClose}`}
                            onClick={() => close.current()}
                            aria-label='关闭分享面板'
                        >
                            <svg
                                width='18'
                                height='18'
                                viewBox='0 0 24 24'
                                fill='none'
                                aria-hidden='true'
                                focusable='false'
                            >
                                <path
                                    d='M6 6L18 18M18 6L6 18'
                                    stroke='currentColor'
                                    strokeWidth='1.8'
                                    strokeLinecap='round'
                                />
                            </svg>
                        </button>
                    )}
                </div>
            )}
            <section
                className={`${styles.sheet}${isPoster ? ` ${styles.posterSheet}` : ''}`}
                key={isPoster ? 'poster-tools' : 'share-tools'}
                ref={panel}
                role='dialog'
                aria-modal='true'
                aria-labelledby={titleId.current}
                aria-describedby={preview ? `${titleId.current}-preview` : undefined}
                tabIndex={-1}
            >
                <h2
                    id={titleId.current}
                    className={styles.title}
                >{title}
                </h2>
                {!previewOnly && (
                    <>
                        <button
                            type='button'
                            className={styles.close}
                            onClick={() => close.current()}
                            aria-label='关闭分享面板'
                        >{isPoster ? '×' : '关闭'}
                        </button>
                        <div
                            className={styles.actions}
                        >
                            {actions.map(action => (
                                <button
                                    className={styles.action}
                                    key={action.key}
                                    type='button'
                                    data-share-action={action.key}
                                    onClick={() => onAction(action.key)}
                                    disabled={Boolean(busyKey) || action.disabled}
                                    aria-busy={busyKey === action.key}
                                >
                                    <span
                                        className={styles.icon}
                                        style={icons[action.icon] ? undefined : { backgroundColor: action.color }}
                                    >
                                        <ActionIcon
                                            type={action.icon}
                                            src={action.image}
                                        />
                                    </span>
                                    <span className={styles.label}>{action.label}</span>
                                </button>
                            ))}
                        </div>
                    </>
                )}
                {message && (
                    <p
                        className={styles.message}
                        role='status'
                    >{message}
                    </p>
                )}
                {children}
            </section>
        </div>,
        document.body
    );
}
