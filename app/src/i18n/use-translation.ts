/**
 * 组件里的翻译 Hook：订阅语言变化，切语言时组件会重渲染。
 *
 * 只要组件里出现 `t(...)`，就必须用这里的 `t`（而不是直接 import 模块级 `t`），
 * 否则切换语言后这一屏要等到下次重渲染才会变。
 */

import { useCallback } from 'react';

import { useLanguageStore, type Language } from './language-store';
import { translate, type TranslationParams } from './translate';

export function useLanguage(): { language: Language; setLanguage: (language: Language) => void } {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  return { language, setLanguage };
}

export function useTranslation() {
  const language = useLanguageStore((state) => state.language);
  // 绑定当前语言：把它放进 useMemo/useCallback 依赖即可随语言失效重算。
  const t = useCallback(
    (key: string, params?: TranslationParams) => translate(key, params, language),
    [language],
  );
  return { t, language };
}
