import { pick, randomInt } from '../shared/random';
import { fortuneCards, scholarPortraits } from './result-data';

const schools = [
    '北京大学', '清华大学', '中国人民大学', '北京师范大学', '北京航空航天大学', '北京理工大学',
    '复旦大学', '上海交通大学', '同济大学', '华东师范大学', '浙江大学', '南京大学', '东南大学',
    '武汉大学', '华中科技大学', '中山大学', '华南理工大学', '四川大学', '电子科技大学',
    '西安交通大学', '西北工业大学', '山东大学', '厦门大学', '南开大学', '天津大学',
    '吉林大学', '哈尔滨工业大学', '重庆大学', '大连理工大学', '中国科学技术大学'
];

export const findSchools = query => schools.filter(school => school.includes(query.trim()));

export function createProfile() {
    const birthday = new Date(Date.UTC(randomInt(1999, 2005), randomInt(0, 11), randomInt(1, 28)));
    return {
        name: pick(['林小满', '沈星禾', '周知夏', '陈亦舟', '许言', '夏添']),
        birthday: birthday.toISOString().slice(0, 10), school: pick(schools),
        phone: '1380000' + randomInt(1000, 9999), verifyCode: String(randomInt(100000, 999999))
    };
}

const readings = {
    云程发轫: ['长风初起，万里可期。', '把今天要学的一章读透，你已经向理想走近了一步。'],
    龙跃文渊: ['潜心书海，跃出深渊。', '回头再看曾经卡住的那道题，你会发现自己已经走了很远。'],
    及第花开: ['笔下春来，花开有时。', '给难题一点耐心，也给自己一点时间，积累终会开花。'],
    春闱奏捷: ['春来折桂，捷报相随。', '按自己的节奏完成每场模拟，把熟悉的步骤带进考场。'],
    萤窗雪案: ['一窗灯火，照亮前程。', '日复一日的专注，正让生疏的知识慢慢变得熟悉。'],
    星题雁塔: ['星光引路，雁塔留名。', '把大目标拆成小任务，今晚完成的那一项也值得记下。'],
    璞玉成器: ['细磨成玉，静待生辉。', '每次认真订正一道错题，都是在打磨自己的本领。'],
    磨剑功成: ['经年磨砺，一剑有声。', '按计划回顾那些反复练过的题，扎实的基本功会托住你。'],
    金榜题名: ['胸藏丘壑，金榜可期。', '先把会做的题做稳，再向难题前进一步。'],
    笔落惊风: ['落笔从容，字里生风。', '试着用自己的话讲清一个知识点，下笔时思路就更清楚。']
};

export function drawFortune() {
    const { title, image } = pick(fortuneCards);
    const [content, interpretation] = readings[title];
    return { fortune: { title, image, content, interpretation }, scholar: pick(scholarPortraits) };
}
