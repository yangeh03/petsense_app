/**
 * 中英文切换的公共入口。
 *
 * - 组件里用 `useTranslation()`（订阅语言变化）；
 * - 非 React 模块（services、纯函数）用模块级 `t` / `translate`；
 * - 日期数字用 `dateLocale()` 或 `formatDateTime()` 系列。
 */

export { dateLocale, formatDate, formatDateTime, formatTime, localeFor } from './format';
export {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  parseLanguage,
  useLanguageStore,
} from './language-store';
export type { Language } from './language-store';
export { hasTranslation, t, translate } from './translate';
export type { TranslationParams } from './translate';
export { useLanguage, useTranslation } from './use-translation';
