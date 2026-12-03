/**
 * [POS] 年度报告 H5 场景入口，串联开场视频、第二幕回忆和第三幕学习总结。
 * [INPUT] react (POS: 页面状态与媒体生命周期)、useDemoPage (POS: 页面 head 管理)、
 *         ./style.scss (POS: 全屏布局与图片按钮动效)、
 *         ./report-model (POS: 各幕与海报共用的数据转换)、
 *         common/buffer-music (POS: Web Audio 循环背景音乐)、
 *         ./sound-effects (POS: CDN 音效预请求、解码和动作同步播放)、
 *         ./opening-recovery (POS: 第一幕后台进度与视频画面恢复)、
 *         ./report-data (POS: 本地随机生成年度学习数据)、
 *         ./ninth-scene (POS: 第九幕结果配置、组件与海报生成)、
 *         ./photo-track (POS: 闪光暂停点和前端相纸几何配置)。
 * [OUTPUT] AnnualReportH5：/demo/annual-report 视频场景切换、完整下载 Loading、文案入场完成门槛和学习总结。
 */
import React, { useEffect, useRef, useState } from 'react';
import useDemoPage from '../shared/useDemoPage';
import { createPortal } from 'react-dom';
import Toast from 'antd-mobile/es/components/toast';
import { createBufferMusic } from '../shared/buffer-music';
import ReportToolbarIcon, { useToolbarIcons } from '../shared/ReportToolbarIcon';
import './fonts/fonts.scss';
import styles from './style.module.scss';
import CAMERA_PHOTO_STYLE, { getCameraPhotoStyle } from './photo-track';
import { calculateReportLayout } from './responsive-layout';
import { createDemoReport } from './report-data';
import { buildReportView } from './report-model';
import { createReportSounds } from './sound-effects';
import { createOpeningRecovery } from './opening-recovery';
import { getPaperWipeClip } from './paper-wipe';
import {
    NinthScene, getNinthArt, getNinthPosterArt, createNinthReport, createNinthPoster
} from './ninth-scene';
import reportRegularFont from './fonts/fz-lanting-regular.woff';
import reportEmphasisFont from './fonts/fz-lanting-medium.woff';
import sceneRegularFont from './fonts/fz-zhenghei-regular.woff';
import sceneBoldFont from './fonts/fz-zhenghei-bold.woff';

const VIDEO_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/ad4575eab1b648938ebb97258d7300cb.mp4';
const SECOND_VIDEO_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/f758064b741c46b997222cf14093f35f.mp4';
const BOOK_VIDEO_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/26/53a963eae3824b38b4bff544fed7fb4c.mp4';
// 新版视频与音效等长，完整播放后再交接第四幕。
const BOOK_EXIT_LEAD = 0;
const isBookExitReady = video => Number.isFinite(video.duration) && video.duration > 0 && video.currentTime >= Math.max(0, video.duration - BOOK_EXIT_LEAD);
const BACKGROUND_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/b83fe3f4b5774db295513efa03c87e81.png';
const BUTTON_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/8f4f7b6b5dc84ecf82e8ebb3ce769fd3.png';

const TOOLBAR_ICONS = {
    back: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/e43a9d4cf4244b968b2a7ef089340ec8.png',
    soundOn: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/d80babdeb9b64066b8de318f4cdc7e0f.png',
    soundOff: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/290afa632f394a2e822ac9eae06e484f.png'
};
const BOOK_TRANSITION_COPY_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/26/5fea7d0b950c4265bb32e3cfbf9280d6.png';
const BACKGROUND_MUSIC_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/a2f04746bb67413683d14682269a7562.mp3';
const BACKGROUND_MUSIC_URL1 = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/4dfaa01223b84542b77b0cbe6709eca0.mp3';
const BACKGROUND_MUSIC_URL2 = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/3ebf288a981c4125bfdef293fdf5269a.mp3';
const BACKGROUND_MUSIC_URL3 = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/f005600ac35849fd92a9166fa9234856.mp3';




const SWIPE_HINT_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/b0cb47750b8a464d9897b0988d112ace.png';

const PAGE_ART = [
    { id: 'subject', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/e13a37fef0764f21a09af698b462b849.png' },
    { id: 'star-one', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/2c4277528d87493fa06c39355ae6fdc7.png' },
    { id: 'star-two', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/e591a9b367f14f138cb60088d816821f.png' },
    { id: 'star-three', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/eca499d32766495f9ab2ac77b3474adb.png' }
];

const FIFTH_VIDEO_URL = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/18/1c4f2f406e5949ea96f842a981cd6959.mp4';
const FIFTH_ART = [
    { id: 'background', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/6cded05479794c42bcb70472f859a2cb.png' },
    { id: 'floor', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/a09b698855944046939dac77acd69aa6.png' },
    { id: 'base', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/cc2890dc552146aab60bad04802168e3.png' },
    { id: 'subject', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/7f054455f94d49d2a6e8c19297eca6e5.png' },
    { id: 'flower-small', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/d41343c20c0742d0970eaeaa621cbd37.png' },
    { id: 'flower-pink', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/97db8e4629dd4601b33806de86a0449e.png' },
    { id: 'flower-right', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/3aa4f18d169745879cc7189cf37dceac.png' },
    { id: 'flower-left', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/709db03a47bb405f95a502f01ce90dcb.png' },
    { id: 'flower-tall', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/492d4c31e8fc424fa0f875b7557533b9.png' },
    { id: 'rope', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/e21e599708c94154a3b2c71a6e8fa2fd.png' },
    { id: 'sun-glow', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/9a03897c3c7341f2843cff992762fcea.png' },
    { id: 'sun', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/c2025ceda2cd480388cb7f13048d7bfe.png' },
    { id: 'left', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/4dd383282b9947efbaf9c68f2558c2f3.png' },
    { id: 'right', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/471fbbc106ef41cfbd7dce0984628194.png' }
];

const THEATRE_ART = [
    { id: 'cloud-glow', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/65840adcac91425caa19d54f765a972e.png' },
    { id: 'exclamation', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/acc506a0818c479699f8f2262df3835b.png' },
    { id: 'sleep-one', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/7c16c4733d464888a9943e7d85c6d806.png' },
    { id: 'sleep-two', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/683c3354f9db4f91ab993130cbeac1b9.png' },
    { id: 'sleep-three', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/17a6d68b3f294fddb61543e420700a9d.png' },

    { id: 'night-bg', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/b99f5abfb2054d69900762072508d94e.png' },
    { id: 'night-base', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/61bb9b7620164ea9ac730fc6d02bfe49.png' },
    { id: 'night-person', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/bc044c1945e04358906108858cb5244a.png' },
    { id: 'moon', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/f61faca2ca6c4fc19cb9b3f6d3c215f8.png' },
    { id: 'moon-glow', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/ae8f049d0a0d4496ad79cda987d9dbb3.png' },
    { id: 'night-rope', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/d4e83c40a1fa4971b1818e6d321082aa.png' },
    { id: 'lantern', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/514456d2fa744941936733f87056204d.png' },
    { id: 'pillar', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/877c9815d33b4f4eb279394eb37aa537.png' },
    { id: 'study-bg', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/f0a6ee28e46f4bcf8bc3f0b3f9be1e07.png' },
    { id: 'study-subject', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/18/32364e8956004b6fbbac3b3d6372a94a.png' },
    { id: 'cloud', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/c7980a4888174894a5966d3354f6bfd9.png' }
];

const AWARD_ART = [
    { id: 'award-background', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/630065eacdff48a09995b6cd513024d5.png' },
    { id: 'award-photos', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/8a4712c3459f45ee9fc4318ecfa429a4.png' },
    { id: 'award-figure', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/24e8b22cd39d406bb43037e65fd49bae.png' },
    { id: 'award-left-drops', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/aa5a82b14e3044be87a54dc2f5c4fb00.png' },
    { id: 'award-right-drops', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/ca7e8bfb7a404346938cade279121f02.png' },
    { id: 'award-stage', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/c8a96eac370c40c39966d14ef32bcfb8.png' },
    { id: 'award-seats', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/816de8ab1cc64ee1a159ae6545e60af1.png' }
];

const BOOK_ART = [
    { id: 'book-large', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/b22496bf6c12400caaa207e182d62414.png' },
    { id: 'book-small', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/7f8a03d73ae24ef8b0d665a45737ae59.png' },
    { id: 'book-board', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/01e5338f29ec4505acb291cc9699abed.png' },
    { id: 'book-doll', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/1e96625e1bf24792ac9b2a8072f65f59.png' },
    { id: 'book-medal', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/1b2dd00bdc274ccfbb77a27ea75b48b4.png' },
    { id: 'book-word', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/3c236f481ed843afb55454e6b3c876bf.png' },
    { id: 'book-underline', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/fe2ec247bbb44b2bb43a33da333f2dd4.png' },
    { id: 'book-pink', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/154ea663c55f46bba4bc0382ed4263d7.png' },
    { id: 'book-green', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/feeb54db8cec4d79a193e90b89b883ab.png' },
    { id: 'book-blue', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/13/b21a1d0fdb254e499be7c640804fb4a6.png' }
];

const THIRD_ART = [
    ...BOOK_ART,
    { id: 'background', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/78ab8f860f334ee49480c5027e8f7f4f.png' },
    { id: 'title', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/a4d13f2d58e3497babd36e22341a43e4.png' },
    { id: 'subject', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/cd22bfcdb3824d91b758b102aa486649.png' },
    { id: 'secondary', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/d8dcff873e344958886f533e6633df8e.png' },
    { id: 'reel-left', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/b319a5f452a84a278614fac2d28721fc.png' },
    { id: 'reel-right', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/a3d4aef99ad4482080b283844533cc68.png' },
    { id: 'content-one', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/b7482d917b614a82b62daff55f784c65.png' },
    { id: 'content-two', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/b35e9a2a9e5e44e4bf741aa0e6ad0377.png' },
    { id: 'content-three', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/12/1b696b34c72a489f812f7b64f65c1064.png' }
];
const thirdAssetUrl = id => THIRD_ART.find(asset => asset.id === id).url;
const CAMERA_TRANSITION_ART = [
    { id: 'copy', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/fbfaae81b1064d508088890e7e399726.png', alt: '这一年辛苦了，请查收你的专属高光时刻' },
    { id: 'blue', url: thirdAssetUrl('book-blue') },
    { id: 'yellow', url: PAGE_ART.find(asset => asset.id === 'star-one').url },
    { id: 'pink', url: PAGE_ART.find(asset => asset.id === 'star-three').url }
];

// 视频预加载与场景播放共用同一个请求及 Blob URL。
function createVideoResource (url) {
    const request = new XMLHttpRequest();
    const resource = {
        request, progress: 0, objectUrl: null, error: false, disposed: false, listeners: new Set()
    };
    const notify = () => resource.listeners.forEach(listener => listener());
    const fail = () => {
        if (resource.disposed) return;
        resource.error = true;
        notify();
    };
    request.open('GET', url, true);
    request.responseType = 'blob';
    request.timeout = 120000;
    request.onprogress = (event) => {
        if (resource.disposed) return;
        resource.progress = event.lengthComputable
            ? Math.min(99, Math.floor((event.loaded / event.total) * 100)) : null;
        notify();
    };
    request.onload = () => {
        if (resource.disposed) return;
        if (request.status < 200 || request.status >= 300
            || !request.response || !request.response.size) {
            fail();
            return;
        }
        resource.objectUrl = URL.createObjectURL(request.response);
        resource.progress = 100;
        notify();
    };
    request.onerror = fail;
    request.ontimeout = fail;
    request.send();
    return resource;
}

function disposeVideoResource (resource) {
    if (resource.disposed) return;
    resource.disposed = true;
    resource.listeners.clear();
    resource.request.abort();
    if (resource.objectUrl) URL.revokeObjectURL(resource.objectUrl);
}

function EndingScene ({
    isSixth, isSeventh, scene, setEndingCopyComplete, exiting, onExitComplete, reportView
}) {
    const timestamp = isSixth ? reportView.latestStudy : reportView.earliestStudy;
    const [date, time = '—'] = timestamp.split(' ');
    const displayDate = value => value.replace(/年0?(\d+)月0?(\d+)日/, '年$1月$2日');
    return (
        <section
            className={styles['annual-report-h5__fifth-ending']}
            aria-label={isSeventh ? '第七幕专注回忆' : isSixth ? '第六幕灯火回忆' : '第五幕晨光回忆'}
        >
            <div
                key={isSeventh ? 'seventh-ending' : scene}
                className={`${styles['annual-report-h5__fifth-copy']} ${isSixth && !isSeventh ? styles['annual-report-h5__sixth-copy'] : ''} ${isSeventh ? styles['annual-report-h5__seventh-copy'] : ''} ${exiting ? styles['annual-report-h5__ending-copy-exit'] : ''}`}
                onAnimationEnd={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (exiting) onExitComplete();
                    else setEndingCopyComplete(true);
                }}
            >
                <p className={styles['annual-report-h5__fifth-date']}>{displayDate(isSeventh ? reportView.longestStudyDay : date)}</p>
                {isSeventh ? (
                    <>
                        <p>单日学习 <strong className={styles['annual-report-h5__scene-accent']}>{reportView.longestStudyHours}</strong> 小时</p>
                        <p>每一寸光阴里的坚持</p>
                        <p>都是与梦想的对话</p>
                        <div className={styles['annual-report-h5__scene-copy-group']}>
                            <p>那些悄然累积的时光</p>
                            <p>终将把你托举到</p>
                            <p className={styles['annual-report-h5__scene-emphasis']}>更高、更远的地方</p>
                        </div>
                    </>
                ) : (
                    <>
                        <p className={styles['annual-report-h5__scene-time']}>{time.replace(/^0/, '')}</p>
                        <p>{isSixth ? '喧嚣散尽，你仍与书相伴' : '朝露未晞，你已开始学习'}</p>
                        <div className={styles['annual-report-h5__scene-copy-group']}>
                            <p>{isSixth ? '每一个静谧的深夜' : '每一个早起的清晨'}</p>
                            {isSixth && <p>都在默默铺就</p>}
                            <p className={styles['annual-report-h5__scene-emphasis']}>{isSixth ? '你通往梦想的道路' : '都在拉近你与梦想的距离'}</p>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}

function BookSceneCopy ({ reportView, onComplete }) {
    // 仅第四幕过滤明确的零次数；缺失值“—”继续展示，不冒充零。
    const rows = [
        { id: 'word', label: '词测', value: reportView.wordTests, text: '，一字一词的识记，都是梦想生长的痕迹' },
        { id: 'month', label: '月考', value: reportView.monthTests, text: '，阶段性的小结，都是前行路上的坐标' },
        { id: 'mock', label: '模考', value: reportView.mockExams, text: '，每场实战演练，都是迈向考场的底气' }
    ].filter(row => row.value !== '0' && row.value !== 0);
    return (
        <div className={styles['annual-report-h5__test-book-copy']} data-row-count={rows.length}>
            {rows.length ? rows.map((row, index) => (
                <p key={row.id} onAnimationEnd={index === rows.length - 1 ? onComplete : undefined}>
                    {row.label} <mark>{row.value} 次</mark>{row.text}
                </p>
            )) : <p className={styles['annual-report-h5__test-book-empty']} onAnimationEnd={onComplete}><span>词测、月考、模考</span><span>每一次落笔，都算数</span><span>走过的每一步，都将在考场上回响</span></p>}
        </div>
    );
}

function AwardSceneCopy ({ reportView }) {
    // 文字与插画共用设计坐标，避免 WebView 单独放大 HTML 正文而改变占比。
    const description = `${reportView.teachers}位老师，${reportView.supervisors}位学习管理师，以专业领航，以温情守护。所有的悉心陪伴，都化作了你前进路上的底气。2027考研，愿你提笔从容，落笔生花。`;
    return (
        <svg
            className={styles['annual-report-h5__eighth-copy-art']}
            viewBox='0 0 525 443'
            width='525'
            height='443'
            role='img'
            aria-label={description}
            preserveAspectRatio='xMinYMin meet'
        >
            <g fontFamily='AnnualReportZhengHei, sans-serif' fontSize='24' fontWeight='400' fill='#fff'>
                <text x='0' y='40'><tspan fill='#fff17c' fontSize='42' fontWeight='700'>{reportView.teachers}</tspan><tspan> 位老师</tspan></text>
                <text x='0' y='94'><tspan fill='#fff17c' fontSize='42' fontWeight='700'>{reportView.supervisors}</tspan><tspan> 位学习管理师</tspan></text>
                <text x='0' y='148'>以专业领航，以温情守护</text>
                <text x='0' y='202'>所有的悉心陪伴</text>
                <text x='0' y='256'>都化作了你前进路上的底气</text>
                <text x='0' y='365'>2027考研</text>
                <text x='0' y='415' fill='#fff17c' fontSize='36' fontWeight='700'>愿你提笔从容，落笔生花</text>
            </g>
        </svg>
    );
}

function shouldShowSwipeHint ({
    loading, isPageTwo, pageReady, storyComplete, isPageThree, thirdPageReady, thirdComplete, isBook, bookReady, bookComplete,
    isEndingScene, endingVideoEnded, endingCopyComplete, isEighth
}) {
    return !loading && (
        (isPageTwo && pageReady && storyComplete)
        || (isPageThree && thirdPageReady && thirdComplete)
        || (isBook && bookReady && bookComplete)
        || (isEndingScene && endingVideoEnded && endingCopyComplete)
        || (isEighth && endingVideoEnded && endingCopyComplete)
    );
}

function FifthStage ({
    fifthStageRef, fifthArtAttempt, isFifth, isTheatre, fifthSceneReady, handoffH5, transitionVideoVisible, photoPhase, onPhotoComplete,
    setFifthArtReady, setFifthArtErrors, chapter, phase, onPullEnd, onSlideEnd, morningIntroStarted, exitedChapter, awardPhase, awardVisible, onCurtainEnd, awardAttempt,
    ninthVisible, ninthRevealing, ninthInteractive, onNinthEntranceComplete, onReplay, onSave, saving, onLuckyDraw, ninthReport, preloadStep
}) {
    const isCameraIntro = isFifth && photoPhase !== 'complete';
    const assetImage = (id, className) => {
        const asset = [...FIFTH_ART, ...THEATRE_ART, ...AWARD_ART].find(item => item.id === id);
        return (
            <img
                key={`${className || id}-${id.startsWith('award-') ? awardAttempt : 0}`}
                className={styles[className || `annual-report-h5__morning-${id}`]}
                src={(preloadStep >= (id.startsWith('award-') ? 8 : ['study-bg', 'study-subject', 'cloud', 'cloud-glow', 'exclamation', 'sleep-one', 'sleep-two', 'sleep-three'].includes(id) ? 7 : THEATRE_ART.some(item => item.id === id) ? 6 : 5) || isTheatre) ? asset.url : undefined}
                alt=''
                draggable={false}
                onLoad={() => { setFifthArtReady(previous => ({ ...previous, [id]: true })); setFifthArtErrors(previous => ({ ...previous, [id]: false })); }}
                onError={() => { setFifthArtReady(previous => ({ ...previous, [id]: false })); setFifthArtErrors(previous => ({ ...previous, [id]: true })); }}
            />
        );
    };
    const hangingClass = target => `${styles['annual-report-h5__theatre-hanging']} ${phase === 'pull' && chapter === target ? styles['annual-report-h5__theatre-pull'] : exitedChapter === target ? styles['annual-report-h5__theatre-hanging-away'] : ''}`;
    const pullEnd = (event) => { if (event.target === event.currentTarget) onPullEnd(); };
    return (
        <div
            ref={fifthStageRef}
            key={`fifth-art-${fifthArtAttempt}`}
            className={`${styles['annual-report-h5__fifth-stage']} ${((isFifth || isTheatre) && fifthSceneReady) || handoffH5 ? styles['annual-report-h5__fifth-stage-active'] : ''} ${isCameraIntro && phase === 'idle' && fifthSceneReady ? styles['annual-report-h5__fifth-stage-photo'] : ''} ${handoffH5 ? styles['annual-report-h5__fifth-stage-handoff'] : ''} ${isCameraIntro ? styles[transitionVideoVisible ? 'annual-report-h5__fifth-stage-video-enter' : 'annual-report-h5__fifth-stage-await-frame'] : ''} ${isFifth && photoPhase === 'animating' ? styles['annual-report-h5__camera-photo-running'] : ''}`}
            style={CAMERA_PHOTO_STYLE}
            aria-hidden={!ninthVisible}
        >
            {isFifth && photoPhase === 'animating' && (
                <div
                    className={styles['annual-report-h5__camera-photo-viewport']}
                    aria-hidden='true'
                >
                    <div className={styles['annual-report-h5__camera-photo-sheet']}>
                        <div className={styles['annual-report-h5__camera-photo-paper']} />
                    </div>
                </div>
            )}
            <div className={styles['annual-report-h5__camera-scene-viewport']}>
                <div
                    className={styles['annual-report-h5__fifth-scene-art']}
                    onAnimationEnd={(event) => { if (event.target === event.currentTarget && photoPhase === 'animating') onPhotoComplete(); }}
                >
                    <div
                        className={`${styles['annual-report-h5__theatre-track']} ${phase === 'slide' ? styles['annual-report-h5__theatre-slide'] : ''}`}
                        style={{ transform: `translateX(calc(var(--report-scene-step, 10.09rem) * ${-(chapter - 5)}))` }}
                        onTransitionEnd={(event) => { if (event.target === event.currentTarget && event.propertyName === 'transform') onSlideEnd(); }}
                    >
                        {assetImage('floor', 'annual-report-h5__theatre-floor-bridge')}
                        <div className={styles['annual-report-h5__morning-backdrop']}>{assetImage('background')}</div>
                        <div className={styles['annual-report-h5__night-backdrop']}>{assetImage('night-bg')}</div>
                        <div className={styles['annual-report-h5__study-backdrop']}>{assetImage('study-bg')}</div>
                        <div className={styles['annual-report-h5__theatre-panel']}>
                            <div className={styles['annual-report-h5__theatre-panel-content']}>
                            <div className={`${styles['annual-report-h5__morning-garden']} ${isFifth && photoPhase === 'complete' && phase === 'idle' && !exitedChapter ? styles['annual-report-h5__morning-garden-active'] : ''}`}>
                                {assetImage('flower-pink')}
                                {assetImage('subject')}
                                {['flower-tall', 'flower-left', 'flower-right', 'flower-small'].map(id => assetImage(id))}
                            </div>
                            <div
                                className={hangingClass(5)}
                                onAnimationEnd={pullEnd}
                            >
                                <div className={`${styles['annual-report-h5__sun-rig']} ${morningIntroStarted ? styles['annual-report-h5__sun-rig-ready'] : ''} ${chapter !== 5 ? styles['annual-report-h5__sun-rig-paused'] : ''}`}>
                                    {assetImage('rope')}{assetImage('sun')}{assetImage('sun-glow')}
                                </div>
                            </div>
                        </div>
                            </div>
                        <div className={`${styles['annual-report-h5__theatre-panel']} ${styles['annual-report-h5__theatre-night']} ${chapter === 6 && phase === 'idle' && awardPhase === 'idle' ? styles['annual-report-h5__theatre-night-active'] : ''}`}>
                            <div className={styles['annual-report-h5__theatre-panel-content']}>
                            {assetImage('night-base')}{assetImage('night-person')}{assetImage('lantern')}
                            <div
                                className={hangingClass(6)}
                                onAnimationEnd={pullEnd}
                            >
                                <div className={`${styles['annual-report-h5__sun-rig']} ${styles['annual-report-h5__moon-rig']} ${chapter === 6 && phase !== 'slide' ? styles['annual-report-h5__sun-rig-ready'] : ''}`}>
                                    {assetImage('night-rope')}{assetImage('moon')}{assetImage('moon-glow')}
                                </div>
                            </div>
                        </div>
                            </div>
                        <div className={`${styles['annual-report-h5__theatre-panel']} ${styles['annual-report-h5__theatre-study']} ${chapter === 7 && phase === 'idle' && awardPhase === 'idle' ? styles['annual-report-h5__sleep-active'] : ''}`}>
                            <div className={styles['annual-report-h5__theatre-panel-content']}>
                            {assetImage('study-subject')}{assetImage('exclamation')}{assetImage('sleep-one')}{assetImage('sleep-two')}{assetImage('sleep-three')}
                            <div
                                className={hangingClass(7)}
                                onAnimationEnd={pullEnd}
                            >
                                <div className={`${styles['annual-report-h5__sun-rig']} ${styles['annual-report-h5__theatre-cloud']} ${chapter === 7 && phase !== 'slide' ? styles['annual-report-h5__sun-rig-ready'] : ''}`}>
                                    {assetImage('night-rope')}{assetImage('cloud')}{assetImage('cloud-glow')}
                                </div>
                            </div>
                        </div>
                            </div>
                        {assetImage('pillar', 'annual-report-h5__theatre-pillar-one')}
                        {assetImage('pillar', 'annual-report-h5__theatre-pillar-two')}
                    </div>
                    {assetImage('base')}
                    <div className={`${styles['annual-report-h5__award-scene']} ${awardVisible ? styles['annual-report-h5__award-scene-active'] : ''}`}>
                        {['award-background', 'award-stage', 'award-photos', 'award-left-drops', 'award-right-drops', 'award-figure', 'award-seats'].map(id => assetImage(id))}
                    </div>
                    {(preloadStep >= 9 || ninthVisible) && <NinthScene
                        report={ninthReport}
                        visible={ninthVisible}
                        revealing={ninthRevealing}
                        onEntranceComplete={onNinthEntranceComplete}
                        interactive={ninthInteractive}
                        attempt={awardAttempt}
                        onLoad={(id) => { setFifthArtReady(previous => ({ ...previous, [id]: true })); setFifthArtErrors(previous => ({ ...previous, [id]: false })); }}
                        onError={id => setFifthArtErrors(previous => ({ ...previous, [id]: true }))}
                        onReplay={onReplay}
                        onLuckyDraw={onLuckyDraw}
                        onSave={onSave}
                        saving={saving}
                    />}
                    <div
                        className={`${styles['annual-report-h5__curtains']} ${ninthVisible ? styles['annual-report-h5__curtains-ninth'] : ''} ${morningIntroStarted ? styles['annual-report-h5__curtains-ready'] : ''} ${awardPhase === 'closing' ? styles['annual-report-h5__curtains-closing'] : ''} ${awardPhase === 'closed' ? styles['annual-report-h5__curtains-closed'] : ''} ${awardPhase === 'opening' ? styles['annual-report-h5__curtains-opening'] : ''} ${awardPhase === 'done' ? styles['annual-report-h5__curtains-award-open'] : ''}`}
                        onAnimationEnd={(event) => {
                            if (event.target.className === styles['annual-report-h5__morning-left']) onCurtainEnd('left');
                            if (event.target.className === styles['annual-report-h5__morning-right']) onCurtainEnd('right');
                        }}
                    >
                        <div className={styles['annual-report-h5__curtain-layer-left']}>{assetImage('left')}</div>
                        <div className={styles['annual-report-h5__curtain-layer-right']}>{assetImage('right')}</div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function getSceneLoading ({
    awardPhase, awardReady, awardError, theatrePhase, theatreError, isFifth, fifthSceneReady, fifthSceneError, isBook, bookReady, bookError, isPageThree, thirdPageReady, thirdPageError,
    isPageTwo, pageReady, pageError, isLoading, progress,
    isVideoScene
}) {
    const loading = awardPhase === 'closed' && !awardReady ? !awardError : theatrePhase === 'waiting' ? !theatreError : isFifth && !fifthSceneReady ? !fifthSceneError : isBook ? !bookReady && !bookError : isPageThree ? !thirdPageReady && !thirdPageError
        : isPageTwo ? !pageReady && !pageError : isLoading;
    const loadingProgress = awardPhase === 'closed' ? null : isFifth && !fifthSceneReady && progress === 100 ? null : isVideoScene ? progress : null;
    const imagePageError = isFifth ? fifthSceneError : isBook ? bookError : isPageThree ? thirdPageError : pageError;
    return { loading, loadingProgress, imagePageError };
}

export default function AnnualReportH5 () {
    useDemoPage('年度报告');
    const [reportView] = useState(() => buildReportView(createDemoReport()));
    const [playthrough, setPlaythrough] = useState(0);
    return <ReportScenes key={playthrough} reportView={reportView} onReplay={() => setPlaythrough(value => value + 1)} />;
}

function ReportScenes({ reportView, onReplay }) {
    const videoRef = useRef(null);
    const toolbarIcons = useToolbarIcons(TOOLBAR_ICONS);
    const soundsRef = useRef(null);
    const musicRef = useRef(null);
    const musicStartedRef = useRef(false);
    const musicAutoplayBlockedRef = useRef(false);
    const ninthReport = createNinthReport(reportView);
    const handoffCanvasRef = useRef(null);
    const handoffCancelRef = useRef(null);
    const [handoffActive, setHandoffActive] = useState(false);
    const [handoffH5, setHandoffH5] = useState(false);
    const viewportRef = useRef(null);
    const layoutSyncRef = useRef(null);
    const fifthStageRef = useRef(null);
    const [photoPhase, setPhotoPhase] = useState('video');
    const photoStartedRef = useRef(false);
    const [fifthArtReady, setFifthArtReady] = useState({});
    const [fifthArtErrors, setFifthArtErrors] = useState({});
    const [fifthArtAttempt, setFifthArtAttempt] = useState(0);
    const fifthSceneReady = FIFTH_ART.every(asset => fifthArtReady[asset.id]);
    const fifthSceneError = FIFTH_ART.some(asset => fifthArtErrors[asset.id]);
    const theatreReady = THEATRE_ART.every(asset => fifthArtReady[asset.id]);
    const theatreError = THEATRE_ART.some(asset => fifthArtErrors[asset.id]);
    const [theatreChapter, setTheatreChapter] = useState(5);
    const [awardPhase, setAwardPhase] = useState('idle');
    const [curtainTarget, setCurtainTarget] = useState(8);
    const [savingPoster, setSavingPoster] = useState(false);
    const [ninthEntranceComplete, setNinthEntranceComplete] = useState(false);
    const openingClickRef = useRef(false);
    const savingPosterRef = useRef(false);
    const activeRef = useRef(true);
    const [awardAttempt, setAwardAttempt] = useState(0);
    const curtainEndsRef = useRef(new Set());
    const curtainArt = curtainTarget === 9 ? getNinthArt(ninthReport) : AWARD_ART;
    const awardReady = curtainArt.every(asset => fifthArtReady[asset.id]);
    const awardError = curtainArt.some(asset => fifthArtErrors[asset.id]);
    const [morningIntroStarted, setMorningIntroStarted] = useState(false);
    const morningIntroRef = useRef(false);
    const [theatrePhase, setTheatrePhase] = useState('idle');
    const theatreTargetRef = useRef(5);
    const rigExitRef = useRef(null);
    const rigPulledRef = useRef(false);
    const [exitedChapter, setExitedChapter] = useState(null);
    const frameRef = useRef(null);
    const mediaReadyRef = useRef(false);
    const resourcesRef = useRef({});
    const [showButton, setShowButton] = useState(false);
    const [needsPlay, setNeedsPlay] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [muted, setMuted] = useState(false);
    const [openingSoundsReady, setOpeningSoundsReady] = useState(false);

    useEffect(() => {
        let active = true;
        const sounds = createReportSounds();
        soundsRef.current = sounds;
        musicRef.current = createBufferMusic({ getContext: sounds.getContext });
        sounds.preloadStage(1).then(() => { if (active) setOpeningSoundsReady(true); });
        const onVisibility = () => soundsRef.current.onVisibilityChange();
        document.addEventListener('visibilitychange', onVisibility);
        return () => { active = false; document.removeEventListener('visibilitychange', onVisibility); sounds.dispose(); };
    }, []);
    useEffect(() => { soundsRef.current.setMuted(muted); }, [muted]);
    const [isLoading, setIsLoading] = useState(true);
    const [progress, setProgress] = useState(0);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [scene, setScene] = useState('opening');
    const [openingStarted, setOpeningStarted] = useState(false);
    const [openingVideoReady, setOpeningVideoReady] = useState(false);
    const [musicReady, setMusicReady] = useState(false);
    const [musicError, setMusicError] = useState(false);
    const [musicAttempt, setMusicAttempt] = useState(0);
    const [musicProgress, setMusicProgress] = useState(0);
    const [preloadStep, setPreloadStep] = useState(1);
    const openingPlaybackRef = useRef(false);
    const openingPlayAttemptRef = useRef(0);
    const openingRecoveryRef = useRef(null);
    const openingActionsRef = useRef(null);
    const currentSceneRef = useRef(scene);
    currentSceneRef.current = scene;
    const [backgroundReady, setBackgroundReady] = useState(false);
    const [backgroundError, setBackgroundError] = useState(false);
    const [backgroundAttempt, setBackgroundAttempt] = useState(0);
    const [artReady, setArtReady] = useState({});
    const [artErrors, setArtErrors] = useState({});
    const [storyComplete, setStoryComplete] = useState(false);
    const [thirdReady, setThirdReady] = useState({});
    const [thirdErrors, setThirdErrors] = useState({});
    const [thirdAttempt, setThirdAttempt] = useState(0);
    const [thirdComplete, setThirdComplete] = useState(false);
    const [bookComplete, setBookComplete] = useState(false);
    const bookEntranceRef = useRef({ copy: false, paper: false });
    const [transitionVideoVisible, setTransitionVideoVisible] = useState(false);
    const transitionWaitingRef = useRef(false);
    const [transitionWaiting, setTransitionWaiting] = useState(false);
    const [bookCopyLeaving, setBookCopyLeaving] = useState(false);
    const [endingCopyComplete, setEndingCopyComplete] = useState(false);
    const [endingExiting, setEndingExiting] = useState(false);
    const pendingExitRef = useRef(null);
    const exitLockedRef = useRef(false);
    const swipeRef = useRef(null);
    const bookReady = ['background', 'title', ...BOOK_ART.map(asset => asset.id)].every(id => thirdReady[id]);
    const thirdPageReady = THIRD_ART.filter(asset => !asset.id.startsWith('book-')).every(asset => thirdReady[asset.id]);
    const thirdPageError = THIRD_ART.some(asset => !asset.id.startsWith('book-') && thirdErrors[asset.id]);
    const bookError = ['background', 'title', ...BOOK_ART.map(asset => asset.id)].some(id => thirdErrors[id]);
    const pageReady = backgroundReady && PAGE_ART.every(asset => artReady[asset.id]);
    const pageError = backgroundError || Object.values(artErrors).some(Boolean);
    const isPageTwo = scene === 'page-two';
    const isPageThree = scene === 'page-three';
    const retainSecondPage = isPageTwo || isPageThree;
    const [bookPoster, setBookPoster] = useState(null);
    const [bookPosterComplete, setBookPosterComplete] = useState(false);
    const bookPaperRef = useRef(null);
    const bookPosterRef = useRef(null);
    const [endingVideoEnded, setEndingVideoEnded] = useState(false);
    const isEighth = scene === 'eighth-h5';
    const isNinth = scene === 'ninth-h5';
    const isFifth = scene === 'fifth-video';
    const isCameraIntro = isFifth && photoPhase !== 'complete';
    const isTheatre = ['sixth-h5', 'seventh-h5', 'eighth-h5', 'ninth-h5'].includes(scene);
    const isSixth = ['sixth-h5', 'seventh-h5'].includes(scene);
    const isSeventh = scene === 'seventh-h5';
    const isEndingScene = ['fifth-video', 'sixth-h5', 'seventh-h5'].includes(scene);
    const isBook = scene === 'test-book';
    const isVideoScene = ['opening', 'second-video', 'book-video', 'fifth-video'].includes(scene);
    const { loading, loadingProgress, imagePageError } = getSceneLoading({
        awardPhase,
        awardReady,
        awardError,
        theatrePhase,
        theatreError,
        isFifth,
        fifthSceneReady,
        fifthSceneError,
        isBook,
        bookReady,
        bookError,
        isPageThree,
        thirdPageReady,
        thirdPageError,
        isPageTwo,
        pageReady,
        pageError,
        isLoading: isLoading || (scene === 'opening' && !musicReady && !musicError && !hasError),
        progress: scene === 'opening' ? (progress === null || musicProgress === null ? null : Math.round((progress + musicProgress) / 2)) : progress,
        isVideoScene,
        endingVideoEnded
    });

    const transitionAwaitingInput = (scene === 'book-video' || (isFifth && photoPhase === 'video')) && !loading && !hasError && transitionWaiting && transitionVideoVisible;
    const showSwipeHint = transitionAwaitingInput || shouldShowSwipeHint({
        loading: loading || endingExiting || theatrePhase !== 'idle' || (isFifth && !fifthSceneReady),
        isPageTwo,
        pageReady,
        storyComplete,
        isPageThree,
        thirdPageReady,
        thirdComplete,
        isBook,
        bookReady,
        bookComplete,
        isEndingScene,
        endingVideoEnded,
        endingCopyComplete,
        isEighth
    });


    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return undefined;
        const visualViewport = window.visualViewport;
        let frame = null;
        let disposed = false;
        // 同字号的 HTML 与 SVG 探针比较，检测 WebView 对 HTML 文字的额外放大。
        const probe = document.createElement('div');
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;white-space:nowrap;';
        const htmlProbe = document.createElement('span');
        htmlProbe.textContent = 'MMMMMMMMMM';
        htmlProbe.style.cssText = 'display:inline-block;font:400 20px/1 Arial,sans-serif;letter-spacing:0;padding:0;margin:0;border:0;';
        const svgProbe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svgProbe.setAttribute('width', '400');
        svgProbe.setAttribute('height', '50');
        const svgText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        svgText.setAttribute('x', '0');
        svgText.setAttribute('y', '30');
        svgText.setAttribute('font-family', 'Arial,sans-serif');
        svgText.setAttribute('font-size', '20');
        svgText.setAttribute('font-weight', '400');
        svgText.textContent = htmlProbe.textContent;
        svgProbe.appendChild(svgText);
        probe.appendChild(htmlProbe);
        probe.appendChild(svgProbe);
        viewport.appendChild(probe);
        const syncCanvas = () => {
            frame = null;
            const visibleHeight = (visualViewport && visualViewport.height) || window.innerHeight || document.documentElement.clientHeight || viewport.clientHeight;
            if (visibleHeight <= 0) return;
            const height = Math.ceil(visibleHeight);
            const top = Math.max(0, visualViewport ? visualViewport.offsetTop : 0);
            const heightStyle = `${height}px`;
            const topStyle = `${top}px`;
            if (viewport.style.height !== heightStyle) viewport.style.height = heightStyle;
            if (viewport.style.top !== topStyle) viewport.style.top = topStyle;
            const width = viewport.getBoundingClientRect().width;
            if (width <= 0 || height <= 0) return;
            // 使用画布的实际布局高度反推 rem，避免 WebView 的根字号读数与 rem 布局不一致时整页缩小。
            // computed height 是 transform 前的尺寸，不会重复计入上一帧的缩放。
            const canvas = viewport.querySelector('main');
            const canvasHeight = canvas && parseFloat(window.getComputedStyle(canvas).height);
            const rootRem = canvasHeight > 0 ? canvasHeight / 16.24 : parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 100;
            const video = videoRef.current;
            const layout = calculateReportLayout({ width, height, rootRem, videoWidth: video && video.videoWidth || 750, videoHeight: video && video.videoHeight || 1624 });
            viewport.dataset.layout = layout.mobile ? 'mobile' : 'tablet';
            viewport.style.setProperty('--report-scale', String(layout.scale));
            Object.entries(layout.variables).forEach(([key, value]) => viewport.style.setProperty(key, value));
            const cropX = Math.max(layout.canvasWidth * rootRem * layout.scale - width, 0) / 2;
            viewport.style.setProperty('--report-crop', `${cropX / (rootRem * layout.scale)}rem`);
            viewport.style.setProperty('--report-crop-y', '0rem');
            if (fifthStageRef.current) {
                Object.entries(getCameraPhotoStyle(layout)).forEach(([key, value]) => fifthStageRef.current.style.setProperty(key, value));
            }
            viewport.style.setProperty('--second-unit', '0.01rem');
            const htmlTextWidth = htmlProbe.getBoundingClientRect().width;
            const svgTextWidth = svgText.getBoundingClientRect().width;
            const ratio = svgTextWidth > 0 ? htmlTextWidth / svgTextWidth : 1;
            const fontFactor = Number.isFinite(ratio) && ratio > 1.02 ? Math.max(0.25, 1 / ratio) : 1;
            viewport.style.setProperty('--report-font-factor', String(fontFactor));
        };
        const scheduleSync = () => {
            if (!disposed && frame === null) frame = window.requestAnimationFrame(syncCanvas);
        };
        layoutSyncRef.current = scheduleSync;
        const video = videoRef.current;
        if (video) video.addEventListener('loadedmetadata', scheduleSync);
        syncCanvas();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleSync);
        window.addEventListener('resize', scheduleSync);
        window.addEventListener('orientationchange', scheduleSync);
        window.addEventListener('pageshow', scheduleSync);
        document.addEventListener('visibilitychange', scheduleSync);
        // 兼容原生工具栏动画结束后没有立即派发 resize 的 WebView。
        const settleTimers = [100, 350, 800, 1500, 3000].map(delay => window.setTimeout(scheduleSync, delay));
        if (visualViewport) {
            visualViewport.addEventListener('resize', scheduleSync);
            visualViewport.addEventListener('scroll', scheduleSync);
        }
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleSync) : null;
        if (observer) observer.observe(viewport);
        const fontObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver(scheduleSync) : null;
        if (fontObserver) fontObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
        return () => {
            disposed = true;
            if (layoutSyncRef.current === scheduleSync) layoutSyncRef.current = null;
            if (video) video.removeEventListener('loadedmetadata', scheduleSync);
            if (probe.parentNode) probe.parentNode.removeChild(probe);
            if (frame !== null) window.cancelAnimationFrame(frame);
            window.removeEventListener('resize', scheduleSync);
            window.removeEventListener('orientationchange', scheduleSync);
            window.removeEventListener('pageshow', scheduleSync);
            document.removeEventListener('visibilitychange', scheduleSync);
            settleTimers.forEach(timer => window.clearTimeout(timer));
            if (visualViewport) {
                visualViewport.removeEventListener('resize', scheduleSync);
                visualViewport.removeEventListener('scroll', scheduleSync);
            }
            if (observer) observer.disconnect();
            if (fontObserver) fontObserver.disconnect();
        };
    }, []);

    useEffect(() => { if (layoutSyncRef.current) layoutSyncRef.current(); }, [preloadStep, fifthArtAttempt, scene]);

    useEffect(() => {
        setEndingCopyComplete(false);
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => {
            if (preference.matches) {
                if ((isEndingScene || isEighth) && endingVideoEnded && (!isFifth || fifthSceneReady)) setEndingCopyComplete(true);
            }
        };
        sync();
        if (preference.addEventListener) preference.addEventListener('change', sync);
        else preference.addListener(sync);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', sync);
            else preference.removeListener(sync);
        };
    }, [isEndingScene, isEighth, endingVideoEnded, isFifth, fifthSceneReady, scene]);

    useEffect(() => {
        bookEntranceRef.current = { copy: false, paper: false };
        setBookComplete(false);
        if (!isBook || !bookReady) return undefined;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => { if (preference.matches) { setBookComplete(true); setBookPoster(null); setBookPosterComplete(true); } };
        sync();
        if (preference.addEventListener) preference.addEventListener('change', sync);
        else preference.addListener(sync);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', sync);
            else preference.removeListener(sync);
        };
    }, [isBook, bookReady]);

    useEffect(() => {
        if (!isBook || !bookReady || !bookPoster || bookPosterComplete || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        let frame;
        let started = false;
        const syncEdge = () => {
            const paper = bookPaperRef.current;
            const poster = bookPosterRef.current;
            if (!paper || !poster) return;
            const style = window.getComputedStyle(paper);
            const values = style.transform.match(/^matrix\(([^)]+)\)$/);
            const origin = style.transformOrigin.split(' ').map(parseFloat);
            const result = getPaperWipeClip({
                width: parseFloat(style.width), height: parseFloat(style.height),
                left: paper.offsetLeft, top: paper.offsetTop,
                originX: origin[0], originY: origin[1],
                matrix: values ? values[1].split(',').map(Number) : null,
                canvasWidth: poster.clientWidth, canvasHeight: poster.clientHeight, started
            });
            started = result.started;
            poster.style.clipPath = result.clipPath;
            poster.style.webkitClipPath = result.clipPath;
            frame = window.requestAnimationFrame(syncEdge);
        };
        syncEdge();
        return () => window.cancelAnimationFrame(frame);
    }, [isBook, bookReady, bookPoster, bookPosterComplete]);

    const finishBookEntrance = (part, event) => {
        if (!isBook || !bookReady || event.target !== event.currentTarget) return;
        bookEntranceRef.current[part] = true;
        if (bookEntranceRef.current.copy && bookEntranceRef.current.paper) setBookComplete(true);
    };

    const swipeHandlers = (enabled, next) => ({
        onTouchStart: (event) => { swipeRef.current = enabled ? event.touches[0].clientY : null; },
        onTouchEnd: (event) => {
            const start = swipeRef.current;
            swipeRef.current = null;
            if (enabled && start !== null && start - event.changedTouches[0].clientY > window.innerHeight * 0.05) next();
        },
        onTouchCancel: () => { swipeRef.current = null; },
        onWheel: (event) => { if (enabled && event.deltaY > window.innerHeight * 0.05) next(); }
    });

    const stopWatching = () => {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
    };

    const enterBookAnimation = () => {
        const video = videoRef.current;
        if (scene !== 'book-video' || !mediaReadyRef.current) return;
        setBookPosterComplete(false);
        if (handoffCancelRef.current) { handoffCancelRef.current(); handoffCancelRef.current = null; }
        mediaReadyRef.current = false;
        video.pause();
        stopWatching();
        try {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0);
            setBookPoster(canvas.toDataURL('image/jpeg', 0.85));
        } catch (error) {
            setBookPoster(null);
        }
        setNeedsPlay(false);
        setIsLoading(false);
        setScene('test-book');
    };

    const beginPhotoTakeover = () => {
        if (!isFifth || !fifthSceneReady || !mediaReadyRef.current || photoStartedRef.current) return;
        photoStartedRef.current = true;
        mediaReadyRef.current = false;
        stopWatching();
        const video = videoRef.current;
        video.pause();
        setNeedsPlay(false);
        setIsLoading(false);
        setTransitionVideoVisible(true);
        // 新相机视频已剪到闪光后的干净末帧，按真实结束事件接前端出纸，不再回 seek。
        setPhotoPhase('animating');
    };

    const playOpeningSounds = () => {
        const video = videoRef.current;
        if (scene !== 'opening' || !video || video.paused || video.ended) return;
        // 按页面当前剪辑对齐：开播即拉幕，约 2.16 秒吉祥物首次冒头。
        soundsRef.current.playOnce('openingCurtain', 'openingCurtain', 'video');
        if (video.currentTime >= 2.16) soundsRef.current.playOnce('openingMascot', 'openingMascot', 'video');
    };

    const playOpeningWhoosh = () => {
        const video = videoRef.current;
        if (scene === 'second-video' && video && !video.paused && !video.ended && video.currentTime >= 0.6) {
            soundsRef.current.playOnce('openingWhoosh', 'openingWhoosh', 'video');
        }
    };

    const watchPlayback = () => {
        const video = videoRef.current;
        if (!video) return;
        if (scene === 'second-video') {
            playOpeningWhoosh();
            if (!video.paused && !video.ended) frameRef.current = requestAnimationFrame(watchPlayback);
            return;
        }
        if (scene === 'book-video') {
            if (isBookExitReady(video)) enterBookAnimation();
            else if (!video.paused && !video.ended) frameRef.current = requestAnimationFrame(watchPlayback);
            return;
        }
        if (scene !== 'opening') return;
        playOpeningSounds();
        if (video.currentTime >= 3) setShowButton(true);
        if (!video.paused && !video.ended) frameRef.current = requestAnimationFrame(watchPlayback);
    };

    const playVideo = () => {
        const video = videoRef.current;
        if (!video || !mediaReadyRef.current || document.hidden || (openingRecoveryRef.current && openingRecoveryRef.current.suspended)) return;
        if (transitionWaitingRef.current) {
            video.pause();
            video.currentTime = 0;
            setTransitionVideoVisible(true);
            setHandoffActive(false);
            setHandoffH5(false);
            setNeedsPlay(false);
            return;
        }
        if (scene === 'opening' && !openingStarted) {
            if (!musicReady || !openingVideoReady || !openingSoundsReady || document.hidden || openingPlaybackRef.current) return;
            soundsRef.current.unlock();
            openingPlaybackRef.current = true;
            const music = musicRef.current;
            music.currentTime = 0;
            video.currentTime = 0;
            const attempt = ++openingPlayAttemptRef.current;
            const isCurrent = () => activeRef.current && currentSceneRef.current === 'opening' && openingPlayAttemptRef.current === attempt && !document.hidden && !(openingRecoveryRef.current && openingRecoveryRef.current.suspended);
            // 默认尝试带声音；系统拒绝自动出声时保留开启偏好，先让视频自动播放。
            video.muted = muted;
            video.defaultMuted = muted;
            let musicPlayback;
            let videoPlayback;
            try { musicPlayback = muted ? Promise.resolve(false) : Promise.resolve(music.play()).then(() => true).catch(() => false); }
            catch (error) { musicPlayback = Promise.resolve(false); }
            try { videoPlayback = Promise.resolve(video.play()); }
            catch (error) { videoPlayback = Promise.reject(error); }
            videoPlayback = videoPlayback.catch((error) => {
                if (!isCurrent()) return;
                if (error.name !== 'NotAllowedError' || muted) throw error;
                video.muted = true;
                video.defaultMuted = true;
                return video.play();
            });
            Promise.all([musicPlayback, videoPlayback]).then(([musicPlaying]) => {
                if (!isCurrent() || video.paused) return;
                musicStartedRef.current = musicPlaying;
                musicAutoplayBlockedRef.current = !muted && !musicPlaying;
                setOpeningStarted(true);
                setNeedsPlay(false);
            }).catch(() => {
                // 后台触发的 pause/AbortError 不能把已显示的画面倒回第一帧。
                if (!isCurrent()) return;
                music.pause();
                video.pause();
                setNeedsPlay(true);
                setShowButton(video.currentTime >= 3);
            }).finally(() => {
                if (openingPlayAttemptRef.current === attempt) openingPlaybackRef.current = false;
            });
            return;
        }
        soundsRef.current.unlock();
        const source = video.src;
        const playPromise = video.play();
        if (playPromise) {
            playPromise.catch((error) => {
                if (document.hidden || (openingRecoveryRef.current && openingRecoveryRef.current.suspended) || !videoRef.current || videoRef.current.src !== source) return;
                if (scene === 'opening' && error.name === 'NotAllowedError' && !muted) {
                    video.muted = true;
                    video.defaultMuted = true;
                    if (musicRef.current && musicRef.current.paused) musicAutoplayBlockedRef.current = true;
                    const retryPlayback = video.play();
                    if (retryPlayback) retryPlayback.catch(() => { if (!document.hidden && activeRef.current) setNeedsPlay(true); });
                } else setNeedsPlay(true);
            });
        }
    };

    const resumeTransition = () => {
        if (!transitionWaitingRef.current || !mediaReadyRef.current || !transitionVideoVisible) return;
        soundsRef.current.unlock();
        soundsRef.current.stopGroup('animation');
        transitionWaitingRef.current = false;
        setTransitionWaiting(false);
        if (scene === 'book-video') setBookCopyLeaving(true);
        playVideo();
    };

    const goBack = () => {
        if (window.history.length > 1) window.history.back();
        else window.location.assign('/');
    };

    const preserveVideoFrame = () => {
        const video = videoRef.current;
        const canvas = handoffCanvasRef.current;
        if (!canvas) return;
        try {
            if ((isFifth || isTheatre) && fifthSceneReady && fifthStageRef.current) {
                // 直接保留 H5 图层，避免重新绘制导致滤镜或颜色变化。
                setHandoffH5(true);
                setHandoffActive(true);
                return;
            }
            setHandoffH5(false);
            if (!video.videoWidth || !video.videoHeight) return;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0);
            setHandoffActive(true);
        } catch (error) {
            setHandoffActive(false);
        }
    };

    const revealNextVideo = () => {
        if (!handoffActive && !(['book-video', 'fifth-video'].includes(scene) && !transitionVideoVisible)) return;
        if (handoffCancelRef.current) handoffCancelRef.current();
        const video = videoRef.current;
        const reveal = () => {
            handoffCancelRef.current = null;
            if (['book-video', 'fifth-video'].includes(scene)) setTransitionVideoVisible(true);
            setHandoffActive(false);
            setHandoffH5(false);
        };
        const scheduleFrame = () => {
            if (video.requestVideoFrameCallback) {
                const id = video.requestVideoFrameCallback(reveal);
                handoffCancelRef.current = () => video.cancelVideoFrameCallback(id);
            } else {
                let id = requestAnimationFrame(() => { id = requestAnimationFrame(reveal); });
                handoffCancelRef.current = () => cancelAnimationFrame(id);
            }
        };
        scheduleFrame();
    };


    const startSecondScene = () => {
        if (scene !== 'opening' || openingClickRef.current) return;
        openingClickRef.current = true;
        soundsRef.current.unlock();
        preserveVideoFrame();
        setShowButton(false);
        setNeedsPlay(false);
        setHasError(false);
        setIsLoading(true);
        setProgress(resourcesRef.current['second-video'] ? resourcesRef.current['second-video'].progress : 0);
        mediaReadyRef.current = false;
        stopWatching();
        videoRef.current.pause();
        setScene('second-video');
    };

    const enterThirdScene = () => {
        if (scene !== 'page-two' || !pageReady || !storyComplete) return;
        soundsRef.current.unlock();
        setScene('page-three');
    };

    const startBookVideo = () => {
        if (!isPageThree || !thirdPageReady || !thirdComplete) return;
        soundsRef.current.unlock();
        transitionWaitingRef.current = true;
        setTransitionWaiting(true);
        setBookCopyLeaving(false);
        setTransitionVideoVisible(false);
        setIsLoading(true);
        setNeedsPlay(false);
        setHasError(false);
        setProgress(0);
        setScene('book-video');
    };

    const startFifthVideo = () => {
        if (!isBook || !bookReady || !bookComplete) return;
        soundsRef.current.unlock();
        transitionWaitingRef.current = true;
        setTransitionWaiting(true);
        setTransitionVideoVisible(false);
        setEndingVideoEnded(false);
        setIsLoading(true);
        setNeedsPlay(false);
        setHasError(false);
        setProgress(0);
        setScene('fifth-video');
    };

    const continueAfterRigExit = () => {
        const exit = rigExitRef.current;
        if (!exit || !exit.textDone || !exit.rigDone) return;
        rigExitRef.current = null;
        pendingExitRef.current = null;
        rigPulledRef.current = true;
        setEndingExiting(false);
        exit.next();
    };

    const finishRigExit = () => {
        if (theatrePhase !== 'pull') return;
        setExitedChapter(theatreChapter);
        if (rigExitRef.current) {
            rigExitRef.current.rigDone = true;
            continueAfterRigExit();
        } else {
            setTheatreChapter(theatreTargetRef.current);
            setTheatrePhase('slide');
        }
    };

    const completeEndingExit = () => {
        const next = pendingExitRef.current;
        if (!next) return;
        pendingExitRef.current = null;
        if (rigExitRef.current) {
            rigExitRef.current.textDone = true;
            continueAfterRigExit();
            return;
        }
        setEndingExiting(false);
        next();
    };

    const requestEndingExit = (next) => {
        if (!endingVideoEnded || !endingCopyComplete || exitLockedRef.current) return;
        soundsRef.current.unlock();
        exitLockedRef.current = true;
        pendingExitRef.current = next;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) completeEndingExit();
        else {
            setEndingExiting(true);
            if (isEndingScene) {
                rigExitRef.current = { next, textDone: false, rigDone: false };
                setTheatrePhase('pull');
            }
        }
    };

    useEffect(() => {
        if (!endingExiting) return undefined;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => { if (preference.matches) completeEndingExit(); };
        sync();
        if (preference.addEventListener) preference.addEventListener('change', sync);
        else preference.addListener(sync);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', sync);
            else preference.removeListener(sync);
        };
    }, [endingExiting]);

    const completeTheatreTransition = () => {
        const target = theatreTargetRef.current;
        setTheatreChapter(target);
        rigPulledRef.current = false;
        setExitedChapter(null);
        setTheatrePhase('idle');
        setScene(target === 6 ? 'sixth-h5' : 'seventh-h5');
        setEndingVideoEnded(true);
        setEndingCopyComplete(false);
        setIsLoading(false);
        exitLockedRef.current = false;
    };

    const beginTheatreMotion = () => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) completeTheatreTransition();
        else {
            setIsLoading(false);
            if (rigPulledRef.current) { setTheatreChapter(theatreTargetRef.current); setTheatrePhase('slide'); } else setTheatrePhase('pull');
        }
    };

    const requestTheatre = (target) => {
        theatreTargetRef.current = target;
        setEndingVideoEnded(false);
        setEndingCopyComplete(false);
        setNeedsPlay(false);
        if (theatreReady) beginTheatreMotion();
        else { setIsLoading(true); setTheatrePhase('waiting'); }
    };

    useEffect(() => {
        if (theatrePhase === 'waiting' && theatreReady) beginTheatreMotion();
    }, [theatrePhase, theatreReady]);

    useEffect(() => {
        if (!['pull', 'slide'].includes(theatrePhase)) return undefined;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => {
            if (!preference.matches) return;
            if (rigExitRef.current) {
                rigExitRef.current.textDone = true;
                rigExitRef.current.rigDone = true;
                continueAfterRigExit();
            } else completeTheatreTransition();
        };
        sync();
        if (preference.addEventListener) preference.addEventListener('change', sync);
        else preference.addListener(sync);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', sync);
            else preference.removeListener(sync);
        };
    }, [theatrePhase]);


    const startSixthScene = () => {
        if (!isFifth || !endingVideoEnded || !fifthSceneReady || !endingCopyComplete) return;
        requestTheatre(6);
    };

    const startSeventhScene = () => {
        if (scene !== 'sixth-h5' || !endingVideoEnded || !endingCopyComplete) return;
        requestTheatre(7);
    };

    const finishAwardOpen = () => {
        setAwardPhase('done');
        setEndingVideoEnded(true);
        setEndingCopyComplete(false);
        setIsLoading(false);
        exitLockedRef.current = false;
    };

    const startAwardCurtains = () => {
        if ((!isSeventh && !isEighth) || !endingVideoEnded || !endingCopyComplete) return;
        setCurtainTarget(isEighth ? 9 : 8);
        curtainEndsRef.current.clear();
        setEndingVideoEnded(false);
        setEndingCopyComplete(false);
        setTheatrePhase('idle');
        setIsLoading(false);
        setAwardPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'closed' : 'closing');
    };

    const finishAwardCurtain = (side) => {
        if (!['closing', 'opening'].includes(awardPhase)) return;
        curtainEndsRef.current.add(side);
        if (curtainEndsRef.current.size !== 2) return;
        if (awardPhase === 'closing') setAwardPhase('closed');
        else finishAwardOpen();
    };

    useEffect(() => {
        if (awardPhase !== 'closed' || !awardReady) return;
        setScene(curtainTarget === 9 ? 'ninth-h5' : 'eighth-h5');
        setTheatreChapter(curtainTarget);
        curtainEndsRef.current.clear();
        setIsLoading(false);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finishAwardOpen();
        else setAwardPhase('opening');
    }, [awardPhase, awardReady, curtainTarget]);

    useEffect(() => {
        if (!['closing', 'opening'].includes(awardPhase)) return undefined;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => {
            if (!preference.matches) return;
            if (awardPhase === 'closing') setAwardPhase('closed');
            else finishAwardOpen();
        };
        sync();
        if (preference.addEventListener) preference.addEventListener('change', sync);
        else preference.addListener(sync);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', sync);
            else preference.removeListener(sync);
        };
    }, [awardPhase]);

    useEffect(() => {
        activeRef.current = true;
        return () => { activeRef.current = false; };
    }, []);

    useEffect(() => {
        setNinthEntranceComplete(false);
        if (!isNinth || awardPhase !== 'done') return undefined;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => { if (preference.matches) setNinthEntranceComplete(true); };
        sync();
        if (preference.addEventListener) preference.addEventListener('change', sync);
        else preference.addListener(sync);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', sync);
            else preference.removeListener(sync);
        };
    }, [isNinth, awardPhase]);

    const openLuckyDraw = () => {
        if (!isNinth || awardPhase !== 'done' || !ninthEntranceComplete) return;
        window.location.assign('/demo/lucky-draw');
    };

    const saveNinthPoster = async () => {
        if (!isNinth || awardPhase !== 'done' || !ninthEntranceComplete || savingPosterRef.current) return;
        savingPosterRef.current = true;
        setSavingPoster(true);
        try {
            const blob = await createNinthPoster(ninthReport);
            if (!activeRef.current) return;
            const url = URL.createObjectURL(blob);
            try {
                const link = document.createElement('a');
                link.href = url;
                link.download = '我的年度报告.png';
                document.body.appendChild(link);
                link.click();
                link.remove();
            } finally {
                window.setTimeout(() => URL.revokeObjectURL(url), 60000);
            }
        } catch (error) {
            if (activeRef.current) Toast.show({ content: error.message || '图片保存失败，请重试', duration: 2500 });
        } finally {
            savingPosterRef.current = false;
            if (activeRef.current) setSavingPoster(false);
        }
    };

    const finishEndingVideo = () => {
        if (endingVideoEnded) return;
        if (isFifth && !morningIntroRef.current) {
            morningIntroRef.current = true;
            setMorningIntroStarted(true);
        }
        exitLockedRef.current = false;
        setEndingExiting(false);
        const video = videoRef.current;
        stopWatching();
        mediaReadyRef.current = false;
        video.pause();
        setNeedsPlay(false);
        setIsLoading(false);
        setEndingVideoEnded(true);
        // 照片动画完成后由 H5 接管，视频仍停在闪光后的原生画面。
    };

    const completePhotoTakeover = () => {
        if (!isFifth || !photoStartedRef.current || photoPhase !== 'animating') return;
        setPhotoPhase('complete');
        finishEndingVideo();
    };

    useEffect(() => {
        if (!isFifth || photoPhase !== 'animating') return undefined;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => { if (preference.matches) completePhotoTakeover(); };
        sync();
        if (preference.addEventListener) preference.addEventListener('change', sync);
        else preference.addListener(sync);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', sync);
            else preference.removeListener(sync);
        };
    }, [isFifth, photoPhase]);

    const retry = () => {
        if (scene === 'opening' && musicError) {
            setMusicError(false);
            setHasError(false);
            setNeedsPlay(false);
            setMusicAttempt(value => value + 1);
            if (resourcesRef.current.opening && resourcesRef.current.opening.error) setLoadAttempt(value => value + 1);
            return;
        }
        if (awardPhase === 'closed' && awardError) {
            setFifthArtReady((previous) => {
                const next = { ...previous };
                curtainArt.forEach((asset) => { delete next[asset.id]; });
                return next;
            });
            setFifthArtErrors({});
            setAwardAttempt(awardAttempt + 1);
        } else if (theatrePhase === 'waiting' && theatreError) {
            setFifthArtErrors({});
            setFifthArtAttempt(fifthArtAttempt + 1);
        } else if (isFifth && fifthSceneError) {
            setFifthArtReady({});
            setFifthArtErrors({});
            setFifthArtAttempt(fifthArtAttempt + 1);
        } else if (isPageThree || isBook) {
            setThirdReady({});
            setThirdErrors({});
            setThirdAttempt(thirdAttempt + 1);
        } else if (isPageTwo) {
            setBackgroundError(false);
            setBackgroundReady(false);
            setArtReady({});
            setArtErrors({});
            setBackgroundAttempt(backgroundAttempt + 1);
        } else if (hasError) {
            if (['book-video', 'fifth-video'].includes(scene)) setTransitionVideoVisible(false);
            setLoadAttempt(loadAttempt + 1);
        } else {
            playVideo();
        }
    };

    openingActionsRef.current = { playVideo, preserveVideoFrame, playBackgroundMusic: () => {
        const music = musicRef.current;
        if (!muted && music && musicStartedRef.current) {
            const playback = music.play();
            if (playback) playback.catch(() => { musicAutoplayBlockedRef.current = true; });
        }
    }, openingStarted };

    useEffect(() => {
        if (scene !== 'opening') return undefined;
        const recovery = createOpeningRecovery({
            video: videoRef.current,
            onSuspend: () => {
                openingPlayAttemptRef.current += 1;
                openingPlaybackRef.current = false;
                stopWatching();
                if (videoRef.current.readyState >= 2) openingActionsRef.current.preserveVideoFrame();
                if (musicRef.current) musicRef.current.pause();
                setNeedsPlay(false);
            },
            onRestore: ({ time, ended, shouldResume }) => {
                if (!activeRef.current || currentSceneRef.current !== 'opening') return;
                setShowButton(time >= 3);
                setHasError(false);
                setHandoffActive(false);
                setHandoffH5(false);
                setNeedsPlay(false);
                mediaReadyRef.current = true;
                if (!ended && (shouldResume || !openingActionsRef.current.openingStarted)) openingActionsRef.current.playVideo();
                openingActionsRef.current.playBackgroundMusic();
            }
        });
        openingRecoveryRef.current = recovery;
        return () => { openingPlayAttemptRef.current += 1; openingPlaybackRef.current = false; recovery.dispose(); if (openingRecoveryRef.current === recovery) openingRecoveryRef.current = null; };
    }, [scene]);

    useEffect(() => {
        const video = videoRef.current;
        const resources = resourcesRef.current;
        const viewportClass = 'annual-report-h5-active';
        const hadViewportClass = document.documentElement.classList.contains(viewportClass);
        document.documentElement.classList.add(viewportClass);
        const pauseWhenHidden = () => {
            if (document.hidden && currentSceneRef.current !== 'opening') video.pause();
        };
        document.addEventListener('visibilitychange', pauseWhenHidden);
        return () => {
            document.removeEventListener('visibilitychange', pauseWhenHidden);
            pendingExitRef.current = null;
            rigExitRef.current = null;
            if (handoffCancelRef.current) handoffCancelRef.current();
            if (!hadViewportClass) document.documentElement.classList.remove(viewportClass);
            Object.values(resources).forEach(disposeVideoResource);
            resourcesRef.current = {};
        };
    }, []);

    useEffect(() => {
        const music = musicRef.current;
        const ready = () => setMusicReady(true);
        const failed = () => {
            setMusicError(true);
            if (openingActionsRef.current && openingActionsRef.current.openingStarted) musicAutoplayBlockedRef.current = true;
            else { setHasError(true); setNeedsPlay(true); setIsLoading(false); }
        };
        music.addEventListener('canplay', ready);
        music.addEventListener('error', failed);
        return () => { music.removeEventListener('canplay', ready); music.removeEventListener('error', failed); };
    }, []);

    useEffect(() => {
        const music = musicRef.current;
        const resource = createVideoResource(BACKGROUND_MUSIC_URL);
        resourcesRef.current.music = resource;
        setMusicReady(false);
        setMusicProgress(0);
        const update = () => {
            setMusicProgress(resource.progress);
            if (resource.error) {
                setMusicError(true);
                setHasError(true);
                setIsLoading(false);
                setNeedsPlay(true);
            } else if (resource.objectUrl && music.src !== resource.objectUrl) {
                music.src = resource.objectUrl;
                music.load();
            }
        };
        resource.listeners.add(update);
        update();
        return () => { resource.listeners.delete(update); disposeVideoResource(resource); };
    }, [musicAttempt]);

    useEffect(() => {
        if (scene !== 'opening' || !musicReady || !openingVideoReady || !openingSoundsReady || hasError || openingStarted) return;
        mediaReadyRef.current = true;
        setIsLoading(false);
        playVideo();
    }, [scene, musicReady, openingVideoReady, openingSoundsReady, hasError, openingStarted]);

    useEffect(() => {
        if (!openingStarted) return undefined;
        let cancelled = false;
        const cleanups = new Set();
        const image = url => new Promise(resolve => {
            const img = new Image();
            const finish = () => { clearTimeout(timer); img.onload = null; img.onerror = null; cleanups.delete(cancel); resolve(); };
            const cancel = () => { finish(); img.src = ''; };
            const timer = setTimeout(finish, 20000);
            cleanups.add(cancel);
            img.onload = finish;
            img.onerror = finish;
            img.src = url;
        });
        const video = (key, url) => new Promise(resolve => {
            const resource = resourcesRef.current[key] || (resourcesRef.current[key] = createVideoResource(url));
            const finish = () => { resource.listeners.delete(update); cleanups.delete(finish); resolve(); };
            const update = () => { if (resource.objectUrl || resource.error || resource.disposed) finish(); };
            cleanups.add(finish);
            resource.listeners.add(update);
            update();
        });
        const groups = [
            { step: 2, images: [BACKGROUND_URL, ...PAGE_ART.map(a => a.url)], video: ['second-video', SECOND_VIDEO_URL] },
            { step: 3, images: THIRD_ART.filter(a => !a.id.startsWith('book-')).map(a => a.url) },
            { step: 4, images: [BOOK_TRANSITION_COPY_URL, ...BOOK_ART.map(a => a.url), ...CAMERA_TRANSITION_ART.filter(a => a.id !== 'copy').map(a => a.url)], video: ['book-video', BOOK_VIDEO_URL] },
            { step: 5, images: [...FIFTH_ART, ...CAMERA_TRANSITION_ART].map(a => a.url), video: ['fifth-video', FIFTH_VIDEO_URL] },
            { step: 6, images: THEATRE_ART.filter(a => !['study-bg', 'study-subject', 'cloud', 'cloud-glow', 'exclamation', 'sleep-one', 'sleep-two', 'sleep-three'].includes(a.id)).map(a => a.url) },
            { step: 7, images: THEATRE_ART.filter(a => ['study-bg', 'study-subject', 'cloud', 'cloud-glow', 'exclamation', 'sleep-one', 'sleep-two', 'sleep-three'].includes(a.id)).map(a => a.url) },
            { step: 8, images: AWARD_ART.map(a => a.url) },
            { step: 9, images: [...new Set([...getNinthArt(ninthReport), ...getNinthPosterArt(ninthReport)].map(a => a.url))] }
        ];
        (async () => {
            for (const group of groups) {
                if (cancelled) return;
                setPreloadStep(group.step);
                await Promise.all([...new Set(group.images)].map(image).concat(group.video ? [video(...group.video)] : [], [soundsRef.current.preloadStage(group.step)]));
            }
        })();
        return () => { cancelled = true; cleanups.forEach(cleanup => cleanup()); };
    }, [openingStarted]);

    useEffect(() => {
        if (!['opening', 'second-video', 'book-video', 'fifth-video'].includes(scene)) return undefined;
        const video = videoRef.current;
        const resources = resourcesRef.current;
        // 后台预加载失败不打断第一幕；进入第二幕时重新请求。
        if (resources[scene] && resources[scene].error) {
            disposeVideoResource(resources[scene]);
            delete resources[scene];
        }
        if (!resources[scene]) {
            resources[scene] = createVideoResource(scene === 'opening' ? VIDEO_URL : scene === 'second-video' ? SECOND_VIDEO_URL : scene === 'book-video' ? BOOK_VIDEO_URL : FIFTH_VIDEO_URL);
        }
        const resource = resources[scene];
        if (scene === 'fifth-video') {
            photoStartedRef.current = false;
            setPhotoPhase('video');
            morningIntroRef.current = false;
            setMorningIntroStarted(false);
        }
        let active = true;
        mediaReadyRef.current = false;
        if (scene === 'opening') {
            setOpeningVideoReady(false);
            if (openingRecoveryRef.current) openingRecoveryRef.current.reset();
        }
        setIsLoading(true);
        setHasError(false);
        setNeedsPlay(false);
        setShowButton(false);

        const update = () => {
            if (!active) return;
            setProgress(resource.progress);
            if (resource.error) {
                mediaReadyRef.current = false;
                setIsLoading(false);
                setHasError(true);
                setNeedsPlay(true);
            } else if (resource.objectUrl && video.src !== resource.objectUrl) {
                // 仅使用完整下载的本地文件，复用后台已完成或仍在进行的请求。
                video.src = resource.objectUrl;
                video.load();
            }
        };
        resource.listeners.add(update);
        update();

        return () => {
            active = false;
            resource.listeners.delete(update);
            if (handoffCancelRef.current) {
                handoffCancelRef.current();
                handoffCancelRef.current = null;
            }
            mediaReadyRef.current = false;
            stopWatching();
            video.pause();
            video.removeAttribute('src');
            video.load();
            disposeVideoResource(resource);
            if (resources[scene] === resource) delete resources[scene];
        };
    }, [loadAttempt, scene]);

    useEffect(() => {
        setStoryComplete(false);
        setThirdComplete(false);
        if (!(isPageTwo && pageReady) && !(isPageThree && thirdPageReady)) return undefined;
        // 减少动态效果时 CSS 不触发 animationend，应直接开放点击。
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const syncPreference = () => {
            if (preference.matches) {
                if (isPageTwo) setStoryComplete(true);
                if (isPageThree) setThirdComplete(true);
            }
        };
        syncPreference();
        if (preference.addEventListener) preference.addEventListener('change', syncPreference);
        else preference.addListener(syncPreference);
        return () => {
            if (preference.removeEventListener) preference.removeEventListener('change', syncPreference);
            else preference.removeListener(syncPreference);
        };
    }, [isPageTwo, pageReady, isPageThree, thirdPageReady]);

    useEffect(() => {
        const video = videoRef.current;
        if (isFifth && theatrePhase === 'idle' && fifthSceneReady && !photoStartedRef.current && !endingVideoEnded && !hasError && !mediaReadyRef.current
            && video && video.src && video.readyState >= 3) {
            mediaReadyRef.current = true;
            setIsLoading(false);
            if (transitionWaitingRef.current) playVideo();
            else if (document.hidden) setNeedsPlay(true);
            else playVideo();
        }
    }, [isFifth, theatrePhase, fifthSceneReady, endingVideoEnded, hasError, loadAttempt]);

    const playBackgroundMusic = () => {
        const music = musicRef.current;
        if (!music || document.hidden || !openingStarted) return;
        musicStartedRef.current = true;
        const playback = music.play();
        if (playback) playback.catch((error) => {
            if (document.hidden || error.name === 'AbortError') return;
            if (activeRef.current && music.paused) musicAutoplayBlockedRef.current = true;
        });
    };

    const toggleBackgroundMusic = () => {
        const retryPlayback = musicAutoplayBlockedRef.current;
        musicAutoplayBlockedRef.current = false;
        if (muted || retryPlayback) {
            soundsRef.current.setMuted(false);
            soundsRef.current.unlock();
            setMuted(false);
            playBackgroundMusic();
        } else {
            soundsRef.current.setMuted(true);
            setMuted(true);
            if (musicRef.current) musicRef.current.pause();
        }
    };

    useEffect(() => {
        const music = musicRef.current;
        if (!music) return undefined;
        const resume = () => {
            if (document.hidden || muted) music.pause();
            else if (musicStartedRef.current && !(openingRecoveryRef.current && openingRecoveryRef.current.suspended)) playBackgroundMusic();
        };
        resume();
        document.addEventListener('visibilitychange', resume);
        return () => document.removeEventListener('visibilitychange', resume);
    }, [muted]);

    useEffect(() => {
        const music = musicRef.current;
        return () => {
            if (!music) return;
            music.dispose();
        };
    }, []);

    // CSS animationstart 在真实延迟结束后触发，避免预加载时提前播放或定时漂移。
    const onSceneAnimationStart = (event) => {
        const target = event.target;
        const has = name => target.classList.contains(styles[`annual-report-h5__${name}`]);
        const animation = event.animationName || '';
        if (isPageTwo && pageReady && has('story-copy') && animation.includes('annual-report-copy-reveal')) soundsRef.current.playOnce('openingText');
        if (isPageThree && thirdPageReady && has('third-paper') && animation.includes('annual-report-film-enter')) soundsRef.current.playOnce('thirdPrint');
        if (scene === 'book-video' && !bookCopyLeaving && has('book-transition-copy-image') && animation.includes('annual-camera-transition-copy-enter')) soundsRef.current.playOnce('bookText');
        if (isBook && bookReady) {
            if (has('book-board') && animation.includes('annual-book-settle')) soundsRef.current.playOnce('bookCard');
            if (has('book-medal') && animation.includes('annual-medal-flip')) soundsRef.current.playOnce('medal');
            if (target.parentElement && target.parentElement.classList.contains(styles['annual-report-h5__test-book-copy']) && target === target.parentElement.firstElementChild && animation.includes('annual-book-copy-in')) soundsRef.current.playOnce('testData');
        }
        if (isCameraIntro && transitionWaiting && has('camera-transition-copy') && animation.includes('annual-camera-transition-copy-enter')) soundsRef.current.playOnce('cameraText');
        if (animation.includes('annual-theatre-pull') && has('theatre-hanging')) {
            soundsRef.current.playOnce(theatreChapter === 5 ? 'sunPull' : theatreChapter === 6 ? 'moonPull' : 'cloudPull');
        }
        if (animation.includes('annual-sun-drop') && has('sun-rig')) {
            if (theatreChapter === 6 && has('moon-rig')) soundsRef.current.playOnce('moonDrop');
            if (theatreChapter === 7 && has('theatre-cloud')) soundsRef.current.playOnce('cloudDrop');
        }
        if (has('morning-left') && animation.includes('annual-curtain-close-left')) {
            if (awardPhase === 'closing') soundsRef.current.playOnce(curtainTarget === 9 ? 'awardClose' : 'studyClose');
            if (awardPhase === 'opening') soundsRef.current.playOnce(curtainTarget === 9 ? 'resultOpen' : 'awardOpen');
        }
        if (isEighth && has('morning-award-photos') && animation.includes('annual-award-photos-enter')) soundsRef.current.playOnce('awardPhotos');
        if (isNinth && awardPhase === 'done') {
            if ((target.getAttribute('data-ninth-asset') === 'ninth-heading' || has('ninth-keyword-text')) && animation.includes('annual-ninth-heading')) soundsRef.current.playOnce('resultTitle');
            if (has('ninth-statistic') && target.getAttribute('data-flip-index') === '0' && animation.includes('annual-ninth-flip')) soundsRef.current.playOnce('resultCards');
        }
    };

    useEffect(() => {
        if (theatrePhase === 'slide') soundsRef.current.playOnce(theatreChapter === 6 ? 'slideNight' : 'slideStudy');
    }, [theatrePhase, theatreChapter]);

    useEffect(() => {
        if (!isFifth || photoPhase !== 'animating' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        // 音轨本身在放大动作前约 815ms 起音；实际 H5 放大从出纸动画的 68% 开始。
        return soundsRef.current.scheduleOnce('photoZoom', Math.max(0, parseFloat(CAMERA_PHOTO_STYLE['--camera-photo-duration']) * 0.68 - 815));
    }, [isFifth, photoPhase]);

    const thirdImageProps = id => ({
        src: (preloadStep >= (id.startsWith('book-') ? 4 : 3) || isPageThree && !id.startsWith('book-') || isBook) ? thirdAssetUrl(id) : undefined,
        onLoad: () => {
            setThirdReady(previous => ({ ...previous, [id]: true }));
            setThirdErrors(previous => ({ ...previous, [id]: false }));
        },
        onError: () => {
            setThirdReady(previous => ({ ...previous, [id]: false }));
            setThirdErrors(previous => ({ ...previous, [id]: true }));
        },
        draggable: false
    });

    return (
        <div
            ref={viewportRef}
            className={styles['annual-report-viewport']}
        >
            <main
                className={`${styles['annual-report-h5']} ${isPageTwo ? styles['annual-report-h5__second-page'] : ''}`}
                aria-label='年度报告'
                onAnimationStart={onSceneAnimationStart}
                onClickCapture={(event) => {
                    soundsRef.current.unlock();
                    if (!muted && videoRef.current) { videoRef.current.muted = false; videoRef.current.defaultMuted = false; }
                    if (openingStarted && !event.target.closest('[data-report-sound]') && musicRef.current && musicRef.current.paused) {
                        if (musicAutoplayBlockedRef.current) {
                            musicAutoplayBlockedRef.current = false;
                            soundsRef.current.setMuted(false);
                            setMuted(false);
                            playBackgroundMusic();
                        } else if (!muted) playBackgroundMusic();
                    }
                }}
            >
                {createPortal(<>
                    <link rel='preload' as='font' type='font/woff' href={sceneRegularFont} crossOrigin='anonymous' />
                    <link rel='preload' as='font' type='font/woff' href={sceneBoldFont} crossOrigin='anonymous' />
                    <link
                        rel='preload'
                        as='font'
                        type='font/woff'
                        href={reportRegularFont}
                        crossOrigin='anonymous'
                    />
                    <link
                        rel='preload'
                        as='font'
                        type='font/woff'
                        href={reportEmphasisFont}
                        crossOrigin='anonymous'
                    />
                    <link
                        rel='preload'
                        as='image'
                        href={BUTTON_URL}
                    />
                </>, document.head)}

                <video
                    ref={videoRef}
                    className={`${styles['annual-report-h5__video']} ${!isVideoScene || (isFifth && !isCameraIntro) ? styles['annual-report-h5__video-hidden'] : ''} ${scene === 'book-video' || isCameraIntro ? styles[transitionVideoVisible ? 'annual-report-h5__book-video-enter' : 'annual-report-h5__book-video-wait'] : ''}`}
                    muted={muted}
                    playsInline
                    webkit-playsinline='true'
                    x5-playsinline='true'
                    x5-video-player-type='h5-page'
                    preload='auto'
                    onCanPlay={() => {
                        if (scene === 'opening') { setOpeningVideoReady(true); return; }
                        if (theatrePhase !== 'idle' || endingVideoEnded || !isVideoScene || mediaReadyRef.current || hasError || !videoRef.current.src || (isFifth && (!fifthSceneReady || photoStartedRef.current))) return;
                        mediaReadyRef.current = true;
                        setIsLoading(false);
                        if (transitionWaitingRef.current) {
                            playVideo();
                        } else if (document.hidden) {
                            setNeedsPlay(true);
                        } else {
                            playVideo();
                        }
                    }}
                    onPlaying={() => {
                        if (!isVideoScene) return;
                        if (scene === 'opening' && openingRecoveryRef.current && openingRecoveryRef.current.suspended) { videoRef.current.pause(); return; }
                        if (transitionWaitingRef.current) { playVideo(); return; }
                        if (isFifth && photoStartedRef.current) { videoRef.current.pause(); return; }
                        if (scene === 'opening' && !openingStarted) {
                            if (!musicReady || !openingVideoReady) { videoRef.current.pause(); return; }
                        }
                        soundsRef.current.resumeGroup('video');
                        if (scene === 'book-video') soundsRef.current.playOnce('paperFly', 'paperFly', 'video');
                        if (isFifth && photoPhase === 'video') soundsRef.current.playOnce('cameraPrint', 'cameraPrint', 'video');
                        revealNextVideo();
                        setNeedsPlay(false);
                        setHasError(false);
                        stopWatching();
                        watchPlayback();
                    }}
                    onTimeUpdate={() => {
                        playOpeningWhoosh();
                        playOpeningSounds();
                        if (isFifth && videoRef.current.ended) beginPhotoTakeover();
                        if (scene === 'opening' && !document.hidden && !(openingRecoveryRef.current && openingRecoveryRef.current.suspended)) setShowButton(videoRef.current.currentTime >= 3);
                        if (scene === 'book-video' && (videoRef.current.ended || isBookExitReady(videoRef.current))) enterBookAnimation();
                    }}
                    onPause={() => {
                        if (mediaReadyRef.current && !videoRef.current.ended) soundsRef.current.pauseGroup('video');
                        stopWatching();
                        if (!document.hidden && !(openingRecoveryRef.current && openingRecoveryRef.current.suspended) && mediaReadyRef.current && !videoRef.current.ended && !transitionWaitingRef.current) setNeedsPlay(true);
                    }}
                    onError={() => {
                        if (scene === 'opening' && openingRecoveryRef.current && openingRecoveryRef.current.suspended) return;
                        soundsRef.current.stopGroup('video');
                        if (!isVideoScene) return;
                        stopWatching();
                        mediaReadyRef.current = false;
                        setIsLoading(false);
                        setHasError(true);
                        setNeedsPlay(true);
                    }}
                    onEnded={() => {
                        if (isFifth) { beginPhotoTakeover(); return; }
                        if (isEndingScene) { finishEndingVideo(); return; }
                        if (scene === 'book-video') { enterBookAnimation(); return; }
                        if (scene !== 'second-video') return;
                        stopWatching();
                        mediaReadyRef.current = false;
                        setNeedsPlay(false);
                        setIsLoading(false);
                        setScene('page-two');
                    }}
                    aria-label={isFifth ? '第五幕晨光视频' : scene === 'opening' ? '年度报告开场视频' : scene === 'book-video' ? '测试本过渡视频' : '年度报告第二幕视频'}
                />
                {scene === 'book-video' && transitionVideoVisible && (
                    <div
                        className={`${styles['annual-report-h5__camera-transition']} ${styles['annual-report-h5__camera-transition-visible']} ${styles['annual-report-h5__book-transition-stars']} ${bookCopyLeaving ? styles['annual-report-h5__book-transition-copy-leaving'] : ''}`}
                        aria-hidden='true'
                    >
                        {CAMERA_TRANSITION_ART.filter(asset => asset.id !== 'copy').map(asset => (
                            <img
                                key={asset.id}
                                className={styles[`annual-report-h5__camera-transition-${asset.id}`]}
                                src={asset.url}
                                alt=''
                                draggable={false}
                            />
                        ))}
                    </div>
                )}
                {scene === 'book-video' && transitionVideoVisible && (
                    <div
                        className={`${styles['annual-report-h5__book-transition-copy']} ${bookCopyLeaving ? styles['annual-report-h5__book-transition-copy-leaving'] : ''}`}
                    >
                        <img
                            className={styles['annual-report-h5__book-transition-copy-image']}
                            src={BOOK_TRANSITION_COPY_URL}
                            alt='每一次测试，都是与自己的交手，而你，从未退场'
                            draggable={false}
                        />
                    </div>
                )}
                <canvas
                    ref={handoffCanvasRef}
                    className={`${styles['annual-report-h5__handoff']} ${handoffActive && !handoffH5 ? styles['annual-report-h5__handoff-visible'] : ''}`}
                    aria-hidden='true'
                />
                <div
                    className={`${styles['annual-report-h5__second-canvas']} ${isPageThree && thirdPageReady ? styles['annual-report-h5__second-exit'] : ''}`}
                    aria-hidden={!isPageTwo}
                >
                    {(preloadStep >= 2 || scene !== 'opening') && (
                        <img
                            key={backgroundAttempt}
                            className={`${styles['annual-report-h5__background']} ${!retainSecondPage ? styles['annual-report-h5__scene-hidden'] : ''} ${retainSecondPage && pageReady ? styles['annual-report-h5__background-enter'] : ''}`}
                            src={BACKGROUND_URL}
                            alt=''
                            aria-hidden='true'
                            onLoad={() => {
                                setBackgroundReady(true);
                                setBackgroundError(false);
                            }}
                            onError={() => {
                                setBackgroundReady(false);
                                setBackgroundError(true);
                            }}
                        />
                    )}
                    {(preloadStep >= 2 || scene !== 'opening') && (
                        <div
                            key={`art-${backgroundAttempt}`}
                            className={`${styles['annual-report-h5__composition']} ${!retainSecondPage ? styles['annual-report-h5__scene-hidden'] : ''} ${retainSecondPage && pageReady ? styles['annual-report-h5__background-enter'] : ''} ${isPageTwo && pageReady ? styles['annual-report-h5__composition-active'] : ''}`}
                        >
                            <div className={styles['annual-report-h5__story-position']}>
                                <div className={styles['annual-report-h5__subject-position']}>
                                    {PAGE_ART.map(asset => (
                                        <img
                                            key={asset.id}
                                            className={styles[`annual-report-h5__${asset.id}`]}
                                            src={asset.url}
                                            alt=''
                                            draggable={false}
                                            onLoad={() => {
                                                setArtReady(previous => ({ ...previous, [asset.id]: true }));
                                                setArtErrors(previous => ({ ...previous, [asset.id]: false }));
                                            }}
                                            onError={() => {
                                                setArtReady(previous => ({ ...previous, [asset.id]: false }));
                                                setArtErrors(previous => ({ ...previous, [asset.id]: true }));
                                            }}
                                        />
                                    ))}
                                </div>
                                {retainSecondPage && pageReady && (
                                    <div
                                        className={styles['annual-report-h5__story-copy']}
                                        onAnimationEnd={(event) => {
                                            if (event.target === event.currentTarget) setStoryComplete(true);
                                        }}
                                    >
                                        {reportView.storyLines.map((line, index) => (
                                            <p
                                                key={line}
                                                className={`${styles['annual-report-h5__story-line']} ${index === 0 || index === 2 ? styles['annual-report-h5__story-line-emphasis'] : ''}`}
                                            >
                                                {line}
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                {isPageTwo && pageReady && (
                    <button
                        className={styles['annual-report-h5__next-scene']}
                        type='button'
                        disabled={!storyComplete}
                        aria-label='进入第三幕学习总结'
                        onClick={enterThirdScene}
                        {...swipeHandlers(storyComplete, enterThirdScene)}
                    />
                )}
                {(preloadStep >= 3 || isPageThree || isBook) && (
                    <section
                        key={`third-${thirdAttempt}`}
                        className={`${styles['annual-report-h5__third-scene']} ${((isPageThree || scene === 'book-video') && thirdPageReady) || ((isBook || isCameraIntro) && bookReady) ? styles['annual-report-h5__third-scene-active'] : ''} ${isBook || isCameraIntro ? styles['annual-report-h5__book-scene'] : ''} ${bookPosterComplete ? styles['annual-report-h5__book-content-ready'] : ''} ${isPageThree && thirdPageReady ? styles['annual-report-h5__third-enter'] : ''} ${(scene === 'book-video' || isCameraIntro) && transitionVideoVisible ? styles['annual-report-h5__third-exit'] : ''}`}
                        aria-label='第三幕学习总结'
                        aria-hidden={!((isPageThree && thirdPageReady) || (isBook && bookReady))}
                    >
                        <img
                            {...thirdImageProps('background')}
                            className={styles['annual-report-h5__third-background']}
                            alt=''
                        />
                        <img
                            {...thirdImageProps('title')}
                            className={styles['annual-report-h5__third-title']}
                            alt='新东方考研年度总结，备考颁奖夜'
                        />
                        <div className={styles['annual-report-h5__third-film']}>
                            <img
                                {...thirdImageProps('subject')}
                                className={styles['annual-report-h5__third-paper']}
                                alt=''
                            />
                            <div
                                className={styles['annual-report-h5__third-film-content']}
                                onAnimationEnd={(event) => {
                                    if (isPageThree && event.target === event.currentTarget) setThirdComplete(true);
                                }}
                            >
                                <div className={styles['annual-report-h5__third-heading']}>
                                    <img
                                        {...thirdImageProps('content-one')}
                                        className={styles['annual-report-h5__third-content-title']}
                                        alt='时间的答案'
                                    />
                                    <img
                                        {...thirdImageProps('content-two')}
                                        className={styles['annual-report-h5__third-clock']}
                                        alt=''
                                    />
                                </div>
                                <div className={styles['annual-report-h5__third-metrics']}>
                                    {reportView.learningCopy.map((copy, index) => (
                                        <div
                                            key={copy.id}
                                            className={`${styles['annual-report-h5__third-metric']} ${index === 0 ? styles['annual-report-h5__third-metric-featured'] : ''}`}
                                        >
                                            {index === 0 && (
                                                <img
                                                    {...thirdImageProps('content-three')}
                                                    className={styles['annual-report-h5__third-label']}
                                                    alt=''
                                                />
                                            )}
                                            <p>
                                                {copy.prefix}
                                                {index === 0 ? <strong>{copy.value}</strong> : <mark>{copy.value}</mark>}
                                                {copy.suffix}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className={styles['annual-report-h5__test-book']}>
                            {BOOK_ART.filter(asset => asset.id !== 'book-large').map(asset => (
                                <img
                                    key={asset.id}
                                    {...thirdImageProps(asset.id)}
                                    className={styles[`annual-report-h5__${asset.id}`]}
                                    alt={asset.id === 'book-word' ? '我的测试本' : ''}
                                    onAnimationEnd={(event) => { if (asset.id === 'book-small') finishBookEntrance('paper', event); }}
                                />
                            ))}
                            <div className={styles['annual-report-h5__medal-effects']} aria-hidden='true'>
                                <span className={styles['annual-report-h5__medal-flash']} />
                                {isBook && bookReady && ['book-pink', 'book-green', 'book-blue'].map((id, index) => (
                                    <img key={`burst-${id}-${index}`} src={thirdAssetUrl(id)} alt='' className={styles['annual-report-h5__medal-burst-star']} style={{ '--spark-x': `${[-1.1, 0.4, 1.05][index]}rem`, '--spark-y': `${[-0.25, -1.05, 0.4][index]}rem` }} />
                                ))}
                                {Array.from({ length: 12 }, (_, index) => (
                                    <span key={`ray-${index}`} className={styles['annual-report-h5__medal-ray']} style={{ '--ray-angle': `${index * 30}deg` }}><i /></span>
                                ))}
                                {Array.from({ length: 12 }, (_, index) => {
                                    const angle = index * Math.PI * 2 / 12;
                                    const distance = 0.9 + (index % 3) * 0.2;
                                    return <i key={`spark-${index}`} className={styles['annual-report-h5__medal-spark']} style={{ '--spark-x': `${Math.cos(angle) * distance}rem`, '--spark-y': `${Math.sin(angle) * distance}rem`, '--spark-delay': `${1450 + (index % 3) * 60}ms` }} />;
                                })}
                            </div>
                            <BookSceneCopy
                                reportView={reportView}
                                onComplete={event => finishBookEntrance('copy', event)}
                            />
                        </div>
                        {isBook && bookPoster && (
                            <img
                                ref={bookPosterRef}
                                className={styles['annual-report-h5__book-poster']}
                                src={bookPoster}
                                alt=''
                            />
                        )}
                        <img
                            {...thirdImageProps('book-large')}
                            ref={bookPaperRef}
                            className={`${styles['annual-report-h5__book-large']} ${bookPosterComplete ? styles['annual-report-h5__book-large-covered'] : ''}`}
                            alt=''
                            onAnimationEnd={(event) => { if (event.target === event.currentTarget) { setBookPosterComplete(true); setBookPoster(null); } }}
                        />
                        <div className={styles['annual-report-h5__third-projector']}>
                            <img
                                {...thirdImageProps('secondary')}
                                className={styles['annual-report-h5__third-projector-body']}
                                alt=''
                            />
                            <img
                                {...thirdImageProps('reel-left')}
                                className={`${styles['annual-report-h5__third-reel']} ${styles['annual-report-h5__third-reel-left']}`}
                                alt=''
                            />
                            <img
                                {...thirdImageProps('reel-right')}
                                className={`${styles['annual-report-h5__third-reel']} ${styles['annual-report-h5__third-reel-right']}`}
                                alt=''
                            />
                        </div>
                    </section>
                )}
                {isPageThree && thirdPageReady && (
                    <button
                        className={styles['annual-report-h5__next-scene']}
                        type='button'
                        disabled={!thirdComplete}
                        aria-label='播放过渡视频，进入我的测试本'
                        onClick={startBookVideo}
                        onTouchStart={(event) => {
                            swipeRef.current = thirdComplete ? event.touches[0].clientY : null;
                        }}
                        onTouchEnd={(event) => {
                            const start = swipeRef.current;
                            swipeRef.current = null;
                            if (start !== null && Math.abs(start - event.changedTouches[0].clientY) > window.innerHeight * 0.05) startBookVideo();
                        }}
                        onTouchCancel={() => { swipeRef.current = null; }}
                        onWheel={(event) => {
                            if (Math.abs(event.deltaY) > window.innerHeight * 0.05) startBookVideo();
                        }}
                    />
                )}
                {isBook && bookReady && (
                    <button
                        className={styles['annual-report-h5__next-scene']}
                        type='button'
                        aria-label='进入第五幕晨光'
                        disabled={!bookComplete}
                        onClick={startFifthVideo}
                        {...swipeHandlers(bookComplete, startFifthVideo)}
                    />
                )}
                {(preloadStep >= 5 || isFifth) && (
                    <div
                        className={`${styles['annual-report-h5__camera-transition']} ${isCameraIntro && transitionVideoVisible ? styles['annual-report-h5__camera-transition-visible'] : ''}`}
                        aria-hidden={!(isCameraIntro && transitionVideoVisible)}
                    >
                        {CAMERA_TRANSITION_ART.map(asset => (
                            <img
                                key={asset.id}
                                className={styles[`annual-report-h5__camera-transition-${asset.id}`]}
                                src={asset.url}
                                alt={asset.alt || ''}
                                draggable={false}
                            />
                        ))}
                    </div>
                )}
                {(preloadStep >= 5 || isFifth) && (
                    <FifthStage
                        preloadStep={preloadStep}
                        fifthStageRef={fifthStageRef}
                        transitionVideoVisible={transitionVideoVisible}
                        photoPhase={photoPhase}
                        onPhotoComplete={completePhotoTakeover}
                        fifthArtAttempt={fifthArtAttempt}
                        isFifth={isFifth}
                        isTheatre={isTheatre}
                        morningIntroStarted={morningIntroStarted}
                        chapter={theatreChapter}
                        phase={theatrePhase}
                        onPullEnd={finishRigExit}
                        exitedChapter={exitedChapter}
                        awardPhase={awardPhase}
                        awardVisible={isEighth}
                        ninthReport={ninthReport}
                        ninthVisible={isNinth}
                        ninthRevealing={isNinth && awardPhase === 'done'}
                        ninthInteractive={isNinth && awardPhase === 'done' && ninthEntranceComplete}
                        onNinthEntranceComplete={() => { if (isNinth && awardPhase === 'done') setNinthEntranceComplete(true); }}
                        onReplay={onReplay}
                        onLuckyDraw={openLuckyDraw}
                        onSave={saveNinthPoster}
                        saving={savingPoster}
                        awardAttempt={awardAttempt}
                        onCurtainEnd={finishAwardCurtain}
                        onSlideEnd={() => { if (theatrePhase === 'slide') completeTheatreTransition(); }}
                        fifthSceneReady={fifthSceneReady}
                        handoffH5={handoffH5}
                        setFifthArtReady={setFifthArtReady}
                        setFifthArtErrors={setFifthArtErrors}
                    />
                )}
                {isEndingScene && endingVideoEnded && (!isFifth || fifthSceneReady) && (
                    <EndingScene
                        reportView={reportView}
                        isSixth={isSixth}
                        isSeventh={isSeventh}
                        scene={scene}
                        setEndingCopyComplete={setEndingCopyComplete}
                        exiting={endingExiting}
                        onExitComplete={completeEndingExit}
                    />
                )}
                {isEighth && endingVideoEnded && (
                    <section
                        className={styles['annual-report-h5__fifth-ending']}
                        aria-label='第八幕师生陪伴'
                    >
                        <div
                            className={`${styles['annual-report-h5__fifth-copy']} ${styles['annual-report-h5__eighth-copy']} ${endingExiting ? styles['annual-report-h5__ending-copy-exit'] : ''}`}
                            onAnimationEnd={(event) => {
                                if (event.target !== event.currentTarget) return;
                                if (endingExiting) completeEndingExit();
                                else setEndingCopyComplete(true);
                            }}
                        >
                            <AwardSceneCopy reportView={reportView} />
                        </div>
                    </section>
                )}
                {isFifth && endingVideoEnded && fifthSceneReady && (
                    <button
                        className={styles['annual-report-h5__next-scene']}
                        type='button'
                        disabled={!endingCopyComplete}
                        aria-label='进入第六幕灯火'
                        onClick={() => requestEndingExit(startSixthScene)}
                        {...swipeHandlers(endingCopyComplete && !endingExiting, () => requestEndingExit(startSixthScene))}
                    />
                )}
                {scene === 'sixth-h5' && endingVideoEnded && (
                    <button
                        className={styles['annual-report-h5__next-scene']}
                        type='button'
                        disabled={!endingCopyComplete}
                        aria-label='继续播放，进入第七幕沙漏'
                        onClick={() => requestEndingExit(startSeventhScene)}
                        {...swipeHandlers(endingCopyComplete && !endingExiting, () => requestEndingExit(startSeventhScene))}
                    />
                )}
                {isSeventh && endingVideoEnded && (
                    <button
                        className={styles['annual-report-h5__next-scene']}
                        type='button'
                        disabled={!endingCopyComplete}
                        aria-label='合幕进入第八幕'
                        onClick={() => requestEndingExit(startAwardCurtains)}
                        {...swipeHandlers(endingCopyComplete && !endingExiting, () => requestEndingExit(startAwardCurtains))}
                    />
                )}
                {isEighth && endingVideoEnded && (
                    <button
                        className={styles['annual-report-h5__next-scene']}
                        type='button'
                        disabled={!endingCopyComplete || endingExiting}
                        aria-label='合幕进入第九幕'
                        onClick={() => requestEndingExit(startAwardCurtains)}
                        {...swipeHandlers(endingCopyComplete && !endingExiting, () => requestEndingExit(startAwardCurtains))}
                    />
                )}
                {scene === 'opening' && showButton && (
                    <div className={styles['annual-report-h5__button-position']}>
                        <button
                            className={styles['annual-report-h5__report-button']}
                            type='button'
                            aria-label='开启年度报告'
                            onClick={startSecondScene}
                        >
                            <img
                                src={BUTTON_URL}
                                alt='开启年度报告'
                                draggable={false}
                            />
                        </button>
                    </div>
                )}
                {toolbarIcons.ready && (scene !== 'opening' || openingStarted || (openingVideoReady && musicReady && openingSoundsReady && !hasError && !musicError)) && (
                    <nav
                        className={styles['annual-report-h5__toolbar']}
                        aria-label='年度报告操作'

                    >
                        <button
                            type='button'
                            onClick={goBack}
                            aria-label='返回'
                        >
                            <ReportToolbarIcon name='back' src={TOOLBAR_ICONS.back} status={toolbarIcons.state.back} />
                        </button>
                        <div>
                            <button
                                type='button'
                                className={styles['annual-report-h5__sound']}
                                aria-label={muted ? '开启声音' : '关闭声音'}
                                aria-pressed={!muted}
                                data-report-sound='true'
                                onClick={toggleBackgroundMusic}
                            >
                                <ReportToolbarIcon name={muted ? 'soundOff' : 'soundOn'} src={muted ? TOOLBAR_ICONS.soundOff : TOOLBAR_ICONS.soundOn} status={toolbarIcons.state[muted ? 'soundOff' : 'soundOn']} />
                            </button>

                        </div>
                    </nav>
                )}
                <img
                    className={`${styles['annual-report-h5__swipe-hint']} ${showSwipeHint ? styles['annual-report-h5__swipe-hint-visible'] : ''} ${isPageThree ? styles['annual-report-h5__swipe-hint-third'] : ''}`}
                    src={SWIPE_HINT_URL}
                    alt='上滑继续'
                    aria-hidden={!showSwipeHint}
                />
                {loading && (
                    <div
                        className={`${styles['annual-report-h5__loading']} ${handoffActive || scene === 'book-video' || isFifth ? styles['annual-report-h5__loading-handoff'] : ''}`}
                        role='status'
                        aria-live='polite'
                    >
                        <p className={styles['annual-report-h5__loading-label']}>
                            {awardPhase === 'closed' ? `第${curtainTarget === 9 ? '九' : '八'}幕画面准备中…` : isFifth && !fifthSceneReady ? '第五幕画面准备中…' : isBook ? '测试本准备中…' : isPageThree ? '第三幕准备中…' : isPageTwo ? '第二页准备中…' : scene === 'opening' ? '视频与背景音乐准备中…' : progress === 100 ? '视频准备中…' : '年度报告加载中…'}
                        </p>
                        <progress
                            className={styles['annual-report-h5__loading-progress']}
                            max='100'
                            value={loadingProgress === null ? undefined : loadingProgress}
                            aria-label={isVideoScene ? '视频下载进度' : '图片加载进度'}
                        />
                        <span
                            className={styles['annual-report-h5__loading-percent']}
                            aria-hidden='true'
                        >
                            {loadingProgress === null ? '正在加载' : `${loadingProgress}%`}
                        </span>
                    </div>
                )}
                {transitionAwaitingInput && (
                    <button
                        className={styles['annual-report-h5__transition-start']}
                        type='button'
                        aria-label='点击播放转场视频'
                        onClick={resumeTransition}
                        {...swipeHandlers(transitionAwaitingInput, resumeTransition)}
                    />
                )}
                {!loading && (awardPhase === 'closed' ? awardError : theatrePhase === 'waiting' ? theatreError : isFifth && fifthSceneError ? true : isVideoScene ? needsPlay : imagePageError) && (
                    <div className={styles['annual-report-h5__play-overlay']}>
                        <button
                            className={styles['annual-report-h5__play']}
                            type='button'
                            onClick={retry}
                        >
                            {awardPhase === 'closed' || theatrePhase === 'waiting' || !isVideoScene || (isFifth && fifthSceneError) ? '图片加载失败，点击重试' : hasError ? '视频加载失败，点击重试' : '点击播放'}
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}
