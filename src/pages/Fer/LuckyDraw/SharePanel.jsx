/**
 * [POS] 幸运签分享业务适配层，复用通用 ShareSheet。
 * [INPUT] 分享链接/海报生成回调、当前签文和浏览器保存能力。
 * [OUTPUT] 四项分享动作、环境能力提示、图片预览与 Toast 反馈。
 */
import React, { useEffect, useRef, useState } from 'react';
import ShareSheet, { DEFAULT_SHARE_ACTIONS } from '../shared/ShareSheet';
import Toast from 'antd-mobile/es/components/toast';
import { buildShareText, copyShareText } from './share';

export default function SharePanel ({
    result, link, getPoster, onClose
}) {
    const showActions = !new URLSearchParams(window.location.search).has('sc');
    const [busyKey, setBusyKey] = useState('prepare');
    const [poster, setPoster] = useState('');
    const posterRef = useRef('');
    const alive = useRef(true);
    const busy = useRef(false);
    const closePanel = useRef(onClose);
    closePanel.current = onClose;
    const { fortune } = result;

    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; };
    }, []);

    useEffect(() => {
        let cancelled = false;
        setBusyKey('prepare');
        const loading = Toast.show({
            icon: 'loading', content: '正在生成分享海报…', duration: 0, maskClickable: false, maskStyle: { zIndex: 10010 }
        });
        getPoster(link).then(async (image) => {
            if (cancelled) return;
            // Decode before mounting the preview so the sheet never opens around a blank image.
            const preview = new Image();
            await new Promise((resolve, reject) => {
                preview.onload = resolve;
                preview.onerror = () => reject(new Error('海报图片加载失败'));
                preview.src = image;
            });
            if (typeof preview.decode === 'function') await preview.decode();
            if (cancelled) return;
            posterRef.current = image;
            loading.close();
            setPoster(image);
            setBusyKey('');
            if (!showActions) Toast.show({ content: '长按保存到本地', duration: 2500, maskStyle: { zIndex: 10010 } });
        }).catch(() => {
            if (cancelled) return;
            loading.close();
            closePanel.current();
            Toast.show({ content: '分享海报准备失败，请重新点击分享', duration: 2500, maskStyle: { zIndex: 10010 } });
        });
        return () => { cancelled = true; loading.close(); };
    }, [link, getPoster, showActions]);

    const notify = (text) => {
        if (text) Toast.show({ content: text, duration: 2500, maskStyle: { zIndex: 10010 } });
    };
    const perform = async (key) => {
        if (!link || !posterRef.current || busy.current) return;
        busy.current = true;
        setBusyKey(key);
        const target = key === 'moments' ? '微信朋友圈' : '微信好友';
        try {
            if (key === 'save') {
                const appleBrowser = /iPhone|iPad|iPod/i.test(navigator.userAgent)
                    || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
                if (appleBrowser) {
                    notify('请长按上方海报，选择“存储到照片”或“保存图片”');
                    return;
                }
                const anchor = document.createElement('a');
                if (!('download' in anchor)) {
                    notify('当前浏览器不支持直接下载，请长按海报选择“保存图片”');
                    return;
                }
                anchor.href = posterRef.current;
                anchor.download = '幸运签海报.png';
                document.body.appendChild(anchor);
                anchor.click();
                anchor.remove();
                notify('已发起下载，可在浏览器“下载内容”中查看；也可长按海报保存');
            } else if (key === 'copy') {
                const text = buildShareText(link, fortune);
                const copied = await copyShareText(text);
                if (!alive.current) return;
                notify(copied ? '链接和签文已复制' : '自动复制失败，请重试或生成海报分享');
            } else {
                notify(`请长按海报或点击“保存本地”，保存后打开微信分享到${target === '微信朋友圈' ? '朋友圈' : '好友'}`);
            }
        } catch (error) {
            if (!alive.current) return;
            if (error.name !== 'AbortError') notify('暂时无法完成操作，请重试');
        } finally {
            busy.current = false;
            if (alive.current) setBusyKey('');
        }
    };

    return (
        <ShareSheet
            open={Boolean(poster)}
            onClose={onClose}
            onAction={perform}
            busyKey={busyKey}
            preview={poster}
            posterMode
            previewOnly={!showActions}
            title='分享当前图片到'
            panelAspectRatio={498 / 1080}
            actions={[
                ...DEFAULT_SHARE_ACTIONS.filter(action => ['wechat', 'moments', 'copy'].includes(action.key)),
                {
                    key: 'save', label: '保存本地', icon: 'download', color: '#f3f4f6'
                }
            ].map(action => ({ ...action, disabled: !poster }))}
        />
    );
}
