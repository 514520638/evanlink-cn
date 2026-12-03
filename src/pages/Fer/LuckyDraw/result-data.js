/**
 * [POS] 幸运签书法及学神素材配置。
 * [INPUT] 用户提供的 koocdn PNG (POS: 签文书法、学神头像及装饰素材)。
 * [OUTPUT] fortuneCards、scholarPortraits、resultAssets；抽签时选取成套的签名、书法与学神素材。
 */
const assetBase = 'https://guonei-cos.koocdn.com/tong-manage/2026/11/19/';
const asset = id => `${assetBase}${id}.png`;

export const fortuneCards = [
    { title: '云程发轫', image: asset('745ac8d640d24c50aa9a6ec8b252d19d') },
    { title: '龙跃文渊', image: asset('a5ce62c3f18043dcb58ca4d6a25f9246') },
    { title: '及第花开', image: asset('2cbbac7a58b94fd3992d9d8db7078898') },
    { title: '春闱奏捷', image: asset('abc85eaf123b4987bca10cf0ae9607d4') },
    { title: '萤窗雪案', image: asset('64b8ef41d6e64ddfb33664cf85ce2118') },
    { title: '星题雁塔', image: asset('4ab5ea7b0d784038b8828f344997c6a9') },
    { title: '璞玉成器', image: asset('3afe13529e954fcb96d4eddf4ca5df68') },
    { title: '磨剑功成', image: asset('3e11de0076e249839d8afbb3245b8ae7') },
    { title: '金榜题名', image: asset('79313cf7ceb7472f9b70d0e90fec5a8d') },
    { title: '笔落惊风', image: asset('771075e3d7124dab898389cd396533a4') }
];

export const scholarPortraits = [
    {
        name: '蓝衣学神', image: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/f8ab78ef8067423f82636d9182e1f5f0.png', interpretationImage: asset('d80440fe19294ce29a704b333413b3a3'), color: 'blue', readingImage: asset('30ce81d188414fb59f6ee9f9d7773f3a')
    },
    {
        name: '棕衣学神', image: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/b437726ae1b34843a01fcd008585698c.png', interpretationImage: asset('32c645edaf7a4078bb34b901c95339ac'), color: 'brown', readingImage: asset('5d5ed66f3a9c4c87a346afba9dc9f5dd')
    },
    {
        name: '白衣学神', image: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/3ada1ee7ef5d4bf183f48f9cf5bfaff5.png', interpretationImage: asset('097765609779485fbebfc7680f7a1e53'), color: 'white', readingImage: asset('9c33c5679c374123801a8c14ead2b785')
    },
    {
        name: '紫衣学神', image: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/f309edeec40f430c910d005e04a0c281.png', interpretationImage: asset('8775ea538800409bb44cc938d725c6d2'), color: 'purple', readingImage: asset('97e6b6788ca04f509fb21655b6f8f222')
    }
];

export const resultAssets = {
    poster: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/0a9598791656497188a2b238cbb3681a.jpg',
    video: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/ff4cc6a0b51a4dbbb0bbf466fc9df8ee.mp4',
    flipHint: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/f96587cb5937433a8a7f831a35cc4783.png',
    readingCorners: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/a831d390afed43239914d41833b24cfd.png',
    share: asset('9e69ab3384894b66a2a8eacac88bd6d9'),
    gift: asset('eca29c4f2a5f4addbc69bd476ec65327'),
    interpretationClouds: asset('91389f9b1a07420794ff4c57469fdd19'),
    background: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/ecbfaa9c93c94b05b32809f148e7f03b.png',
    transitionFrame: 'https://guonei-cos.koocdn.com/tong-manage/2026/11/20/22f02db294c4464f943d63b334f13c2e.png',
    redCard: asset('a739b87bc5f047b8ab173a066125f475'),
    goldCard: asset('eac04088458b414491bfd7fef982c612'),
    rank: asset('6f2df2592bcb4db9bbf1aaf606a4b1e4'),
    clouds: asset('fe9cba8c18044c799a9a6be93d952854'),
    mascot: asset('a23119147741407bb3ec549216cbd336')
};
