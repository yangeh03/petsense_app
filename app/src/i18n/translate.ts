/**
 * 翻译入口：中文原文即 key。
 *
 * - 中文模式直接回原文（外加占位符替换），所以中文界面与改造前逐字一致；
 * - 英文模式查 `messages`，查不到回落到中文原文，不会出现空白；
 * - 同一句中文在不同语境需要不同英文时，用 `原文@语境` 形式的 key 消歧
 *   （例如 `t('记录@verb')`），中文模式自动去掉 `@` 之后的部分。
 *
 * 只能在函数或组件渲染时调用：模块顶层调用会把语言固定在加载那一刻。
 */

import { messages } from './messages';
import { useLanguageStore, type Language } from './language-store';

export type TranslationParams = Record<string, string | number>;

const CONTEXT_SEPARATOR = '@';
const PLACEHOLDER = /\{(\w+)\}/g;

function baseKey(key: string): string {
  const index = key.indexOf(CONTEXT_SEPARATOR);
  return index === -1 ? key : key.slice(0, index);
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(PLACEHOLDER, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

export function translate(key: string, params?: TranslationParams, language?: Language): string {
  const active = language ?? useLanguageStore.getState().language;
  if (active === 'zh') return interpolate(baseKey(key), params);
  const template = messages[key] ?? messages[baseKey(key)] ?? baseKey(key);
  return interpolate(template, params);
}

/** 英文模式是否有对应译文（缺表时界面会回落中文）。 */
export function hasTranslation(key: string): boolean {
  return key in messages || baseKey(key) in messages;
}

/** 非 React 模块（services、hooks 之外的纯函数）用的短名。 */
export const t = translate;
