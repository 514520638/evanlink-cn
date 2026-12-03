/**
 * [POS] 本地年度报告字段到各幕展示数据的统一转换，页面与导出共享。
 * [INPUT] report-data 的演示数据（字段保留 season26 前缀）。
 * [OUTPUT] buildReportView、日期/数值格式化；缺失值显示 —，有效 0 不丢失。
 */
const MISSING = '—';
const numeric = (value) => {
    if (!['string', 'number'].includes(typeof value) || String(value).trim() === '') return null;
    const result = Number(value);
    return Number.isFinite(result) && result >= 0 ? result : null;
};
export const formatReportNumber = (value) => {
    const number = numeric(value);
    return number === null ? MISSING : String(Math.round((number + Number.EPSILON) * 100) / 100);
};
export function formatAttendance (value) {
    const text = typeof value === 'string' ? value.trim() : value;
    const percent = typeof text === 'string' && text.endsWith('%');
    const number = numeric(percent ? text.slice(0, -1) : text);
    if (number === null) return MISSING;
    // 历史接口为 0~1 比例；兼容明确带 % 或直接返回 98 的百分数。
    const result = percent || number > 1 ? number : number * 100;
    return result > 100 ? MISSING : formatReportNumber(result);
}
export function formatReportDate (value, withTime = true) {
    if (value === null || value === undefined || value === '') return MISSING;
    const text = String(value).trim();
    const plain = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/);
    if (plain) {
        const [, year, month, day, hour = '0', minute = '0', second = '0'] = plain;
        const date = new Date(Date.UTC(+year, +month - 1, +day));
        if (date.getUTCFullYear() !== +year || date.getUTCMonth() !== +month - 1 || date.getUTCDate() !== +day || +hour > 23 || +minute > 59 || +second > 59) return MISSING;
        const label = `${year}年${month.padStart(2, '0')}月${day.padStart(2, '0')}日`;
        return withTime && plain[4] !== undefined ? `${label} ${hour.padStart(2, '0')}:${minute}` : label;
    }
    const timestamp = /^(?:\d{10}|\d{13})$/.test(text) ? Number(text) * (text.length === 10 ? 1000 : 1) : null;
    if (timestamp === null && !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) return MISSING;
    const date = new Date(timestamp === null ? text : timestamp);
    if (Number.isNaN(date.getTime())) return MISSING;
    const parts = new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(date).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
    const label = `${parts.year}年${parts.month}月${parts.day}日`;
    return withTime ? `${label} ${parts.hour}:${parts.minute}` : label;
}
export function buildReportView (data) {
    const source = data || {};
    const studyHours = formatReportNumber(source.totalStudyDuration);
    const attendance = formatAttendance(source.attendanceRate);
    const mockExams = formatReportNumber(source.mockExamParticipationCount);
    const days = formatReportNumber(source.season26FirstClassTimeDiff);
    return {
        storyLines: [
            formatReportDate(source.season26StartLessonTime, false),
            '你以梦想为题在新东方落笔',
            `${days}天后`,
            '梦想有了形状',
            '这一份，是你与时间的存档'
        ],
        learningCopy: [
            {
                id: 'study', prefix: '累计学习 ', value: studyHours, suffix: ' 小时，你投入的每一小时，都是对未来的见证'
            },
            {
                id: 'attendance', prefix: '出勤率 ', value: `${attendance}%`, suffix: '，你赴约的每一课，时光都记得'
            },
            {
                id: 'homework', prefix: '提交作业 ', value: formatReportNumber(source.homeworkSubmissionCount), suffix: ' 次，每一份作业，都藏着你的认真'
            }
        ],
        monthTests: formatReportNumber(source.monthTestSubmitNum),
        mockExams,
        wordTests: formatReportNumber(source.wordTestTotalSubmitNum),
        earliestStudy: formatReportDate(source.earliestStudyTime),
        latestStudy: formatReportDate(source.latestStudyTime),
        longestStudyDay: formatReportDate(source.longestStudyDay, false),
        longestStudyHours: formatReportNumber(source.longestStudyTime),
        teachers: formatReportNumber(source.season26ServingTeacherCount),
        supervisors: formatReportNumber(source.season26ServingSupervisorCount),
        examYear: source.examYear ? String(source.examYear).trim() : '2027',
        keyword: typeof source.keywords === 'string' ? source.keywords.trim() : '',
        statistics: [
            { label: '年度累计学习', value: studyHours, unit: '小时' },
            { label: '实战演练', value: mockExams, unit: '次' },
            { label: '出勤率', value: attendance, unit: '%' }
        ]
    };
}
