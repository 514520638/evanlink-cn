/**
 * [POS] 第一幕视频恢复控制器的兼容导出。
 * [INPUT] common/media-recovery（原生视频前后台进度和画面恢复）。
 * [OUTPUT] createOpeningRecovery：保持第一幕既有调用接口。
 */
export { createMediaRecovery as createOpeningRecovery } from '../shared/media-recovery';
