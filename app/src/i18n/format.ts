/**
 * 日期与数字格式跟随当前语言。
 *
 * 只换 locale，不换时区：数据来自国内服务端，时间语义仍按 Asia/Shanghai 解释，
 * 显式写了时区的调用点保持原样。
 */

import { useLanguageStore, type Language } from './language-store';

export function localeFor(language?: Language): string {
  const active = language ?? useLanguageStore.getState().language;
  return active === 'en' ? 'en-US' : 'zh-CN';
}

/** 传给 toLocaleString / toLocaleDateString / toLocaleTimeString / Intl.DateTimeFormat。 */
export function dateLocale(): string {
  return localeFor();
}

export function formatDateTime(
  value: string | number | Date,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Date(value).toLocaleString(dateLocale(), options);
}

export function formatDate(
  value: string | number | Date,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Date(value).toLocaleDateString(dateLocale(), options);
}

export function formatTime(
  value: string | number | Date,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Date(value).toLocaleTimeString(dateLocale(), options);
}
