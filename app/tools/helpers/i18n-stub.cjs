/**
 * 测试用的 i18n 桩：固定按中文模式返回，行为与真实实现的中文分支一致。
 *
 * 服务层一旦 import '@/i18n'，vm 测试的注入式 require 必须给出这个模块，
 * 否则会拿到 undefined 直接崩。共享加载器已默认注入；自建 load() 的测试需要自己传。
 */

const PLACEHOLDER = /\{(\w+)\}/g;

function baseKey(key) {
  const index = key.indexOf('@');
  return index === -1 ? key : key.slice(0, index);
}

function interpolate(template, params) {
  if (!params) return template;
  return template.replace(PLACEHOLDER, (match, name) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

function translate(key, params) {
  return interpolate(baseKey(key), params);
}

const useLanguageStore = {
  getState: () => ({ language: 'zh', hydrated: true, setLanguage() {} }),
  setState() {},
  subscribe: () => () => {},
};

const i18nStub = {
  DEFAULT_LANGUAGE: 'zh',
  LANGUAGE_STORAGE_KEY: 'petsense.language',
  parseLanguage: (raw) => (raw === 'en' ? 'en' : 'zh'),
  t: translate,
  translate,
  hasTranslation: () => true,
  dateLocale: () => 'zh-CN',
  localeFor: () => 'zh-CN',
  formatDateTime: (value, options) => new Date(value).toLocaleString('zh-CN', options),
  formatDate: (value, options) => new Date(value).toLocaleDateString('zh-CN', options),
  formatTime: (value, options) => new Date(value).toLocaleTimeString('zh-CN', options),
  useLanguage: () => ({ language: 'zh', setLanguage() {} }),
  useTranslation: () => ({ t: translate, language: 'zh' }),
  useLanguageStore,
};

module.exports = { i18nStub, translate };
