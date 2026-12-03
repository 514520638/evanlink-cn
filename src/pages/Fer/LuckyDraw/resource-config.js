/** [POS] 首页和后续资源清单。 [OUTPUT] 表单素材、音乐、分级预加载清单。 */
import shareIcons from '../shared/ShareSheet/icons';
import { resultAssets, scholarPortraits, fortuneCards } from './result-data';

const assetBase = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/';
export const formAssets = {
    character: `${assetBase}1a9f55f520ea4e5abd8bc1e6b19d7543.png`,
    title: `${assetBase}043082f75a854ed08af8d2afad78fc0f.png`,
    button: `${assetBase}c0912e0fa5104f738f3a88af0dd8b6e8.png`,
    panel: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/a0324a2b94484732a44b3901af0d4f09.png',
    schoolPanel: `${assetBase}fe9407b4e1a5420da3d66e0645ba4cef.png`,
    label: `${assetBase}a02ba41c123e4b93beed9e26b3e96301.png`
};

export const fieldIcons = {
    name: `${assetBase}dd54dbade02c47968fc91d90570cd8c4.png`,
    birthday: `${assetBase}8dcd991643674f3a85f7a6ced0221fd4.png`,
    school: `${assetBase}6c09244e9e8a4e318d73b76f01d688e1.png`,
    phone: `${assetBase}836fe9bd6cc54acaaab39217a52b8ed7.png`
};


export const musicAssets = {
    url: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/23/acc87ed7bcb442daa4899de3edd07e2f.mp3',
    on: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/d80babdeb9b64066b8de318f4cdc7e0f.png',
    off: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/16/290afa632f394a2e822ac9eae06e484f.png'
};
export const toolbarIcons = {
    soundOn: musicAssets.on,
    soundOff: musicAssets.off
};

export const homeImages = shared => [resultAssets.poster, formAssets.character, formAssets.title, formAssets.button, formAssets.label,
    shared ? formAssets.panel : formAssets.schoolPanel, fieldIcons.name, fieldIcons.birthday, fieldIcons.school,
    ...(shared ? [fieldIcons.phone] : [])];
export const resultImages = result => [...Object.entries(resultAssets).filter(([key]) => !['video', 'poster'].includes(key)).map(([, url]) => url),
    result.scholar.image, result.scholar.readingImage, result.fortune.image,
    ...scholarPortraits.map(item => item.interpretationImage)].filter(Boolean);
export const backgroundImages = [...new Set([
    resultAssets.background, resultAssets.transitionFrame, resultAssets.redCard, resultAssets.goldCard,
    ...Object.entries(resultAssets).filter(([key]) => !['video', 'poster'].includes(key)).map(([, url]) => url),
    ...scholarPortraits.flatMap(item => [item.image, item.readingImage, item.interpretationImage]), ...fortuneCards.map(item => item.image), ...Object.values(shareIcons)
])];
