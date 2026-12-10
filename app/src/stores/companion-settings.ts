/**
 * W03 助手设定缓存（agent-w03-spec.md §4.1）：模块级 zustand 单例。
 * 伙伴页三处助手显示名（页头副标题、指向选择、消息标签）与设定页共用，
 * 聊天内直写后经 refresh() 拉齐，改名即时生效。
 */

import { create } from 'zustand';

import { t } from '@/i18n';
import { fetchAssistantSettings, type CompanionSettings } from '@/services/api';

/**
 * 默认助手名。它同时是服务端下发的设定值（会被存下来），
 * 所以这里保持中文原文不变：存储与接口口径不随界面语言变化。
 */
const DEFAULTS: CompanionSettings = {
  assistantName: '照料助手',
  ownerTitle: null,
  verbosity: 'concise',
  proactivity: 1,
};

type CompanionSettingsState = {
  settings: CompanionSettings;
  loaded: boolean;
  refresh: () => Promise<void>;
};

export const useCompanionSettingsStore = create<CompanionSettingsState>((set) => ({
  settings: DEFAULTS,
  loaded: false,
  refresh: async () => {
    try {
      const data = await fetchAssistantSettings();
      set({ settings: { ...DEFAULTS, ...data.settings }, loaded: true });
    } catch {
      // 拉取失败保持当前值（含默认名），不阻塞伙伴页
    }
  },
}));

/**
 * 助手显示名（未加载时用默认「照料助手」）。
 *
 * 存储值不翻译（服务端口径），但「仍是默认名」这一种情况按界面语言显示；
 * 用户自己改过的名字原样显示。
 */
export function assistantDisplayName(settings: CompanionSettings): string {
  const name = settings.assistantName?.trim() || DEFAULTS.assistantName;
  return name === DEFAULTS.assistantName ? t('照料助手') : name;
}
