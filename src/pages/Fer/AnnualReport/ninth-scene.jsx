/**
 * [POS] 第九幕关键词结果页，成组配置公仔与关键词并生成可保存的海报。
 * [INPUT] react (POS: 展示组件)、style.scss (POS: 年报固定画布样式)、
 *         CDN 海报专用 Logo 与渐暗观众席素材。
 * [OUTPUT] NinthScene、结果素材配置、createNinthPoster。
 */
import React from 'react';
import styles from './style.module.scss';

const cdn = file => `https://guonei-cos.koocdn.com/tong-manage/2026/11/18/${file}.png`;
const SHARED_STARS = {
    id: 'stars', url: cdn('4216d6af89364eb9954620beec4b33f7'), x: 2.82, y: 5.22, width: 4.28, height: 1.73
};
const SHARED_DESCRIPTION = '逆袭人设、最佳主角';
const captionAsset = (description, file) => ({ description, url: `https://guonei-cos.koocdn.com/tong-manage/2026/11/19/${file}.png` });
const RESULT_CAPTIONS = {
    koi: captionAsset('幸运人设，欧气满格', '48141c238b7547389076f0e40caa59c3'),
    scholar: captionAsset('如有神助，文思泉涌', '0eca04cef6a54a49b33a903c1236af39'),
    warrior: captionAsset('实力过硬，挥笔如风', 'bfa441d5934f4aef99cadf74235a65dd'),
    carry: captionAsset('高能人设，势不可挡', 'd23b8d167fab4b49b50ccc08d7c60b96'),
    shore: captionAsset('满级玩家，火力全开', 'c78e19861f0a442886e155db917c6b62')
};
const SHARED_CAPTION = {
    id: 'keyword', url: cdn('bbb5ef263d404ceb80e4475881f00105'), x: 3.72, y: 6.61, width: 2.49, height: 0.26
};
const captionFor = report => {
    const result = REPORT_RESULTS[report.result];
    return { ...SHARED_CAPTION, ...(result && result.caption ? { url: result.caption.url } : {}), x: result ? SHARED_CAPTION.x : 2.505 };
};
// 公仔按参考图独立定位（含素材透明边距），同组关键词复用；页面和海报共用坐标，单位 rem。
const resultGroup = ({
    name, heading, headingWidth, headingHeight, figure, figureWidth, figureHeight, figureX, figureY, caption, rare = false, aliases = []
}) => ({
    name,
    aliases,
    description: caption ? caption.description : SHARED_DESCRIPTION,
    caption,
    assets: [
        {
            id: 'figure', url: cdn(figure), x: figureX, y: figureY, width: figureWidth, height: figureHeight
        },
        ...(rare ? [{
            id: 'rare', url: cdn('42adc2ba70ca41e399367bfbde931854'), x: 2.6, y: 3.64, width: 0.87, height: 0.64
        }] : []),
        {
            id: 'heading',
            url: cdn(heading),
            x: 4.985 - Math.min(headingWidth, 3.16) / 2,
            y: 5.95 - headingHeight * Math.min(1, 3.16 / headingWidth) / 2,
            width: Math.min(headingWidth, 3.16),
            height: headingHeight * Math.min(1, 3.16 / headingWidth)
        }
    ]
});
const FIGURE_GROUPS = {
    shore: { caption: RESULT_CAPTIONS.shore,
        figure: '9dc13a2429714670b2d1404269df785f', figureWidth: 2.27, figureHeight: 2.27 * 391 / 234, figureX: 0.72, figureY: 3.70, rare: true
    },
    koi: { caption: RESULT_CAPTIONS.koi, figure: '8b1c770400444b04ab626d1e37312dc4', figureWidth: 2.41, figureHeight: 3.6, figureX: 0.71, figureY: 3.65 },
    scholar: { caption: RESULT_CAPTIONS.scholar, figure: '9df6681488c54cc59d849653d3b899a9', figureWidth: 2.34, figureHeight: 3.58, figureX: 0.71, figureY: 3.64 },
    warrior: { caption: RESULT_CAPTIONS.warrior, figure: 'd2722a2af3a14c3290ebe5a149fa1b43', figureWidth: 2.66, figureHeight: 3.54, figureX: 0.65, figureY: 3.82 },
    carry: { caption: RESULT_CAPTIONS.carry, figure: '7af813ae955d4b66b18354b65f357562', figureWidth: 2.92, figureHeight: 2.92, figureX: 0.34, figureY: 4.19 }
};

export const REPORT_RESULTS = {
    darkHorse: {
        name: '黑马本马',
        aliases: ['黑马本马'],
        description: SHARED_DESCRIPTION,
        assets: [
            {
                id: 'figure', url: cdn('2a6319d474524a95bcb9cbd908643755'), x: 0.36, y: 3.38, width: 2.61, height: 2.61 * 373 / 268
            },
            {
                id: 'rare', url: cdn('42adc2ba70ca41e399367bfbde931854'), x: 2.6, y: 3.64, width: 0.87, height: 0.64
            },
            {
                id: 'heading', url: cdn('6c209a2e024d44e68883a935ff5ec334'), x: 3.45, y: 5.62, width: 3.07, height: 0.83
            }
        ]
    },
    shore: resultGroup({
        ...FIGURE_GROUPS.shore, name: '岸上人', heading: '21d7d09d0151447badb902eb34c4ead9', headingWidth: 2.66, headingHeight: 1.02
    }),
    maxShore: resultGroup({
        ...FIGURE_GROUPS.shore, name: '满级上岸', heading: 'c2ce1e7c57cf489b86bc26323b9f234a', headingWidth: 3.41, headingHeight: 1.09
    }),
    koi: resultGroup({
        ...FIGURE_GROUPS.koi, name: '锦鲤附体', heading: '17ee2f47b7d4436ebd9819fc3f49d236', headingWidth: 3.51, headingHeight: 0.92
    }),
    maxLuck: resultGroup({
        ...FIGURE_GROUPS.koi, name: '幸运值MAX', heading: '26f4f7c4d5f54018a2f6483c3d90ed43', headingWidth: 3.51, headingHeight: 1
    }),
    lucky: resultGroup({
        ...FIGURE_GROUPS.koi, name: '欧气爆棚', heading: 'cfd2b22239b84482b25a67a22dab1bb5', headingWidth: 3.58, headingHeight: 1
    }),
    examGod: resultGroup({
        ...FIGURE_GROUPS.scholar, name: '考神附体', heading: '39e6dfa9a35846bb84a4e7f8d8077629', headingWidth: 3.44, headingHeight: 1.04
    }),
    divinePen: resultGroup({
        ...FIGURE_GROUPS.scholar, name: '下笔如有神', heading: '921324a3a48e4abaa5ee2bfc3502ad85', headingWidth: 3.58, headingHeight: 0.9
    }),
    godlike: resultGroup({
        ...FIGURE_GROUPS.scholar, name: '发挥超神', heading: 'dd4d7b8501cb4d5eb7a69da31f8c064d', headingWidth: 3.4, headingHeight: 0.94
    }),
    victory: resultGroup({
        ...FIGURE_GROUPS.warrior, name: '必胜！', heading: '8d748f85cee34de0974df7a39660c958', headingWidth: 3.16, headingHeight: 1.15, aliases: ['必胜']
    }),
    battleGod: resultGroup({
        ...FIGURE_GROUPS.warrior, name: '考场战神', heading: 'a014a4e375524d7d9f6d7ac1cd895daf', headingWidth: 3.68, headingHeight: 1
    }),
    steady: resultGroup({
        ...FIGURE_GROUPS.warrior, name: '稳定输出', heading: '6ebe7180e28f441d92dbb16ba3b62114', headingWidth: 3.58, headingHeight: 0.95
    }),
    carry: resultGroup({
        ...FIGURE_GROUPS.carry, name: 'carry全场', heading: '065555a07ea54f579d0d6bf5053f5178', headingWidth: 3.5, headingHeight: 0.81
    }),
    highEnergy: resultGroup({
        ...FIGURE_GROUPS.carry, name: '全程高能', heading: 'e983c22f81204a06bcf816db9590394a', headingWidth: 3.07, headingHeight: 0.84
    })
};
export const NINTH_REPORT = {
    result: null,
    keyword: '',
    statistics: [
        { label: '年度累计学习', value: '—', unit: '小时' },
        { label: '实战演练', value: '—', unit: '次' },
        { label: '出勤率', value: '—', unit: '%' }
    ]
};
const normalizeKeyword = value => String(value || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
export function createNinthReport (view) {
    const keyword = normalizeKeyword(view.keyword);
    const result = Object.keys(REPORT_RESULTS).find((key) => {
        const group = REPORT_RESULTS[key];
        return [key, group.name, ...(group.aliases || [])].some(name => normalizeKeyword(name) === keyword);
    }) || null;
    return {
        ...NINTH_REPORT, result, keyword: view.keyword, statistics: view.statistics
    };
}
const resolveResult = report => REPORT_RESULTS[report.result] || { name: report.keyword || '年度关键词', description: SHARED_DESCRIPTION, assets: [] };
const BUTTON_ART = [
    { id: 'button-lucky', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/27/49fb6491632a482aa4dd9ff5c54142aa.png' },
    { id: 'button-save', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/27/b81d48cb18624d5ebb946dc3c0b31c27.png' }
];
const SHARED_ART = [
    {
        id: 'background', url: cdn('3ec7617fe7d643aba410a3734846b3a4'), x: 0, y: 0, width: 7.5, height: 16.24
    },
    {
        id: 'keyword-title', url: cdn('6000b6ace6ee4eb2a1ae1a176934aa76'), x: 3.25, y: 4.12, width: 3.59, height: 0.75
    },
    {
        id: 'panel', url: cdn('5cdf5b9be92148c58fa9485a827c984d'), x: 0.51, y: 5.16, width: 6.56, height: 2.18
    },
    ...[0, 1, 2].map(index => ({
        id: `metric-${index}`, url: cdn('3e2d52ffc4184ed0a906e64b87dbdce6'), x: 0.51 + index * 2.24, y: 7.56, width: 2.07, height: 1.6
    })),
    {
        id: 'sofa', url: cdn('796e8d0a303d48d3a5346a2e7fd60385'), x: 0, y: 9.55, width: 7.5, height: 6.25
    },
    {
        id: 'card', url: cdn('e40b567d567948a687c400e0cfb59106'), x: 0.5, y: 12.65, width: 6.56, height: 2.2
    }
];
export const getNinthArt = report => [...SHARED_ART.filter(asset => asset.id !== 'sofa' && asset.id !== 'card'), { id: 'sofa', url: cdn('224f644a7e874ef5ad8c9190053fbb67'), x: 0, y: 8.78, width: 7.5, height: 4.74 }, ...BUTTON_ART, ...resolveResult(report).assets, SHARED_STARS, captionFor(report)].map(asset => ({ ...asset, id: `ninth-${asset.id}` }));
const position = (asset) => {
    // 背景和座椅铺满，结果内容只在安全区域内等比排布；导出海报仍使用原始数值坐标。
    if (asset.id === 'ninth-background') return { visibility: 'hidden', width: '100%', height: '100%' };
    if (asset.id === 'ninth-sofa') return { left: 0, top: `${asset.y}rem`, width: '100%', height: `${asset.height}rem`, objectFit: 'cover', objectPosition: 'center top' };
    return {
        left: `calc(50% + ${(asset.x - 3.75).toFixed(4)}rem * var(--report-content-scale, 1))`,
        top: `${asset.y + 0.3}rem`,
        width: `calc(${asset.width}rem * var(--report-content-scale, 1))`,
        height: asset.height ? `calc(${asset.height}rem * var(--report-content-scale, 1))` : undefined
    };
};

export function NinthScene ({
    visible, revealing, interactive, attempt, onLoad, onError, onReplay, onSave, onEntranceComplete, saving, onLuckyDraw, report = NINTH_REPORT
}) {
    const result = resolveResult(report);
    const art = getNinthArt(report);
    const imageProps = asset => ({
        src: asset.url,
        'data-ninth-asset': asset.id,
        crossOrigin: 'anonymous',
        draggable: false,
        onLoad: () => onLoad(asset.id),
        onError: () => onError(asset.id)
    });
    return (
        <section
            className={`${styles['annual-report-h5__ninth']} ${visible ? styles['annual-report-h5__ninth-visible'] : ''} ${revealing ? styles['annual-report-h5__ninth-revealing'] : ''} ${interactive ? styles['annual-report-h5__ninth-interactive'] : ''}`}
            style={{ backgroundImage: `linear-gradient(to bottom, transparent 59%, #fff7cf 59%, #fff7cf 69%, #260000 69%), url(${art.find(asset => asset.id === 'ninth-background').url})` }}
            aria-label='第九幕年度关键词'
            aria-hidden={!visible}
        >
            {art.filter(asset => asset.id !== 'ninth-card' && !asset.id.startsWith('ninth-metric-') && !asset.id.startsWith('ninth-button-')).map(asset => (
                <img
                    key={`${asset.id}-${attempt}`}
                    {...imageProps(asset)}
                    style={position(asset)}
                    alt={asset.id === 'ninth-heading' ? result.name : asset.id === 'ninth-keyword' ? result.description : asset.id === 'ninth-keyword-title' ? '你的考研关键词' : ''}
                />
            ))}
            {!report.result && <div className={styles['annual-report-h5__ninth-keyword-text']}>{result.name}</div>}
            <div className={styles['annual-report-h5__ninth-statistics']}>
                {report.statistics.map((stat, index) => {
                    const asset = art.find(item => item.id === `ninth-metric-${index}`);
                    return (
                        <div
                            key={stat.label}
                            className={styles['annual-report-h5__ninth-statistic']}
                            style={position(asset)}
                            data-flip-index={index}
                        >
                            <div
                                className={styles['annual-report-h5__ninth-statistic-back']}
                                aria-hidden='true'
                            />
                            <div className={styles['annual-report-h5__ninth-statistic-front']}>
                                <img
                                    key={`${asset.id}-${attempt}`}
                                    {...imageProps(asset)}
                                    alt=''
                                />
                                <div className={styles['annual-report-h5__ninth-statistic-copy']}>
                                    <span>{stat.label}</span><p><strong>{stat.value}</strong><span>{stat.unit}</span></p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            <div
                className={styles['annual-report-h5__ninth-footer']}
                onAnimationEnd={(event) => { if (event.target === event.currentTarget && revealing) onEntranceComplete(); }}
                aria-hidden={!interactive}
            >
                <div className={styles['annual-report-h5__ninth-actions']}>
                    <button
                        type='button'
                        className={styles['annual-report-h5__ninth-replay']}
                        aria-label='再看一遍'
                        disabled={!interactive || saving}
                        onClick={() => { if (interactive && !saving) onReplay(); }}
                    >再看一遍</button>
                    <button
                        type='button'
                        className={styles['annual-report-h5__ninth-lucky']}
                        aria-label='抽考运签'
                        disabled={!interactive || saving}
                        onClick={() => { if (interactive && !saving) onLuckyDraw(); }}
                    >
                        <img key={`lucky-${attempt}`} {...imageProps(art.find(asset => asset.id === 'ninth-button-lucky'))} alt='' />
                    </button>
                </div>
                <button
                    type='button'
                    className={styles['annual-report-h5__ninth-save']}
                    aria-label={saving ? '正在保存图片' : '保存图片'}
                    aria-busy={saving}
                    disabled={!interactive || saving}
                    onClick={() => { if (interactive && !saving) onSave(); }}
                >
                    <img key={`save-${attempt}`} {...imageProps(art.find(asset => asset.id === 'ninth-button-save'))} alt='' />
                    {saving && <span>保存中…</span>}
                </button>
            </div>
        </section>
    );
}

// 保存版是独立的 750×1334 海报：共用结果组与统计数据，不截取交互页面。
export const NINTH_POSTER_SIZE = { width: 750, height: 1334 };
export const getNinthPosterArt = report => [
    ...SHARED_ART.filter(asset => asset.id !== 'sofa' && asset.id !== 'card'),
    ...resolveResult(report).assets,
    { ...SHARED_STARS, y: 5.6 },
    captionFor(report),
    {
        id: 'audience', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/27/b0d27169e57445838e6984181f851864.png', x: 0, y: 9.16, width: 7.5, height: 4.18
    },
    {
        id: 'curtain-left', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/4dd383282b9947efbaf9c68f2558c2f3.png', x: -4.5, y: -0.25, width: 5.5
    },
    {
        id: 'curtain-right', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/17/471fbbc106ef41cfbd7dce0984628194.png', x: 6.65, y: -0.25, width: 5.5
    },
    {
        id: 'brand', url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/27/9ac0a66013da44b895d950f7485c74ff.png', x: 0.48, y: 0.58, width: 3.6
    }
];
export async function createNinthPoster (report = NINTH_REPORT) {
    const art = getNinthPosterArt(report);
    const images = await Promise.all(art.map(asset => new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('海报素材加载失败，请重试'));
        image.src = asset.url;
    })));
    if (document.fonts) await Promise.all([document.fonts.load('48px DingTalkJinBu'), document.fonts.load('22px FZLanTingHeiS')]);
    const canvas = document.createElement('canvas');
    canvas.width = NINTH_POSTER_SIZE.width;
    canvas.height = NINTH_POSTER_SIZE.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('暂时无法生成海报，请重试');
    context.fillStyle = '#260000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    art.forEach((asset, index) => {
        if (asset.id === 'audience') {
            // 新素材底部渐隐需落在深红底上，避免透出旧背景里的棕色地板。
            context.fillStyle = '#fff7cf';
            context.fillRect(0, asset.y * 100, canvas.width, canvas.height - asset.y * 100);
            context.fillStyle = '#260000';
            context.fillRect(0, 1000, canvas.width, canvas.height - 1000);
        }
        const height = asset.height ? asset.height * 100 : images[index].height * asset.width * 100 / images[index].width;
        context.drawImage(images[index], asset.x * 100, asset.y * 100, asset.width * 100, height);
    });
    if (!report.result) {
        const label = resolveResult(report).name;
        context.textAlign = 'center';
        context.fillStyle = '#300600';
        let size = 64;
        context.font = `${size}px FZLanTingHeiS`;
        while (context.measureText(label).width > 570 && size > 18) {
            size -= 2;
            context.font = `${size}px FZLanTingHeiS`;
        }
        context.fillText(label, 375, 620, 570);
    }
    context.fillStyle = '#6e381c';
    context.textAlign = 'center';
    report.statistics.forEach((stat, index) => {
        const center = 154.5 + index * 224;
        context.font = '22px FZLanTingHeiS';
        context.fillText(stat.label, center, 812);
        context.font = '48px DingTalkJinBu';
        const valueWidth = context.measureText(stat.value).width;
        context.font = '26px FZLanTingHeiS';
        const unitWidth = context.measureText(stat.unit).width;
        const start = center - (valueWidth + unitWidth + 4) / 2;
        context.textAlign = 'left';
        context.font = '48px DingTalkJinBu';
        context.fillText(stat.value, start, 873);
        context.font = '26px FZLanTingHeiS';
        context.fillText(stat.unit, start + valueWidth + 4, 873);
        context.textAlign = 'center';
    });
    return new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('海报生成失败，请重试'))), 'image/png'));
}
