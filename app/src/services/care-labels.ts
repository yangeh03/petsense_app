/**
 * 关怀主题的状态说法（W09）。关怀卡与来自收件箱的锚点卡共用，界面里不出现 open / closed 这类内部状态名。
 */

import { t } from '@/i18n';

/**
 * 已知状态的说法。中文原文是翻译 key；用 getter 让读取时才按当前语言取译文
 * （放在模块顶层求值会把语言冻结在加载那一刻）。
 */
const STATUS_LABELS: Record<string, string> = {
  get open() {
    return t('提醒中');
  },
  get ongoing() {
    return t('持续关注');
  },
  get recovered() {
    return t('已恢复');
  },
  get closed() {
    return t('已关闭@care');
  },
};

/** 已知状态给说法；未知状态返回空串，调用方据此不显示这一行。 */
export function careStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? '';
}
