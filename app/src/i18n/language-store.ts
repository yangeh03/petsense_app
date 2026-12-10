/**
 * 界面语言：默认英文，选择持久化到 AsyncStorage。
 *
 * 读取时机在根布局：语言水合完成前不渲染导航，避免先闪一屏英文再跳中文。
 * 非法或缺失的存储值一律回落到英文（默认英文是产品要求，不是系统语言推断）。
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export type Language = 'en' | 'zh';

export const LANGUAGE_STORAGE_KEY = 'petsense.language';

/** 没有存储值、存储损坏或读取失败都落到英文。 */
export const DEFAULT_LANGUAGE: Language = 'en';

export function parseLanguage(raw: string | null | undefined): Language {
  return raw === 'zh' ? 'zh' : DEFAULT_LANGUAGE;
}

type LanguageState = {
  language: Language;
  /** 存储是否已读过一次；根布局据此决定是否渲染。 */
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setLanguage: (language: Language) => void;
};

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: DEFAULT_LANGUAGE,
  hydrated: false,
  hydrate: async () => {
    if (get().hydrated) return;
    try {
      set({
        language: parseLanguage(await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)),
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },
  setLanguage: (language) => {
    set({ language });
    // 写入失败不阻断使用：本次会话仍保留显式选择。
    void AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language).catch(() => {});
  },
}));
