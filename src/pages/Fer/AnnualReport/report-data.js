// Generate one 2026 study season. All scenes and the exported poster share these values.
import { pick, randomInt } from '../shared/random';
import { REPORT_RESULTS } from './ninth-scene';

export function createDemoReport() {
    const day = 86400000;
    const lastDay = Date.UTC(2026, 10, 30);
    const studyDays = randomInt(160, 320);
    const firstDay = lastDay - studyDays * day;
    const dateAt = offset => new Date(firstDay + offset * day).toISOString().slice(0, 10);
    const minute = () => String(randomInt(0, 59)).padStart(2, '0');

    return {
        examYear: '2027',
        season26StartLessonTime: dateAt(0),
        season26FirstClassTimeDiff: studyDays,
        totalStudyDuration: Math.round(studyDays * randomInt(12, 34)) / 10,
        attendanceRate: randomInt(77, 100) / 100,
        homeworkSubmissionCount: randomInt(45, 130),
        monthTestSubmitNum: randomInt(3, Math.floor(studyDays / 30)),
        mockExamParticipationCount: randomInt(2, 10),
        wordTestTotalSubmitNum: randomInt(35, studyDays),
        earliestStudyTime: `${dateAt(randomInt(1, Math.floor(studyDays / 2)))} 06:${minute()}`,
        latestStudyTime: `${dateAt(randomInt(Math.ceil(studyDays / 2), studyDays))} 23:${minute()}`,
        longestStudyDay: dateAt(randomInt(1, studyDays)),
        longestStudyTime: randomInt(65, 105) / 10,
        season26ServingTeacherCount: randomInt(3, 9),
        season26ServingSupervisorCount: randomInt(1, 3),
        keywords: pick(Object.values(REPORT_RESULTS)).name
    };
}
