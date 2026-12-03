/**
 * [POS] 领取好礼静态长图页面，按图片自然高度支持页面滚动。
 * [INPUT] 用户提供的 CDN 长图、useDemoPage（页面标题）。
 * [OUTPUT] Gift: /demo/lucky-draw/gift 页面。
 */
import React, { useEffect } from 'react';
import useDemoPage from '../shared/useDemoPage';
import styles from './gift.module.scss';

export default function Gift () {
    useDemoPage('领取好礼');
    useEffect(() => { window.scrollTo(0, 0); }, []);

    return (
        <main className={styles.page}>
            <img
                className={styles.poster}
                src='https://guonei-cos.koocdn.com/tong-manage/2026/11/27/a738c4f19c0a457987ff5ff91dfc83b6.png'
                alt='领取好礼活动说明'
                width={740}
                height={2208}
            />
        </main>
    );
}
