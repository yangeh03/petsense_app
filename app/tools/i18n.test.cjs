const assert = require('node:assert/strict');
const { test } = require('node:test');

const { load } = require('./helpers/load-ts.cjs');
const { collect } = require('./check-i18n.cjs');

const describe = (items, render) => items.map(render).join('\n');

test('英文译文表：占位符一致，分片之间没有冲突译法', () => {
  const report = collect();
  assert.ok(report.entryCount > 0, '译文表不应为空');
  assert.equal(
    report.conflicts.length,
    0,
    describe(report.conflicts, (item) => `「${item.key}」在 ${item.a} 与 ${item.b} 译法不同`),
  );
  assert.equal(
    report.placeholderErrors.length,
    0,
    describe(
      report.placeholderErrors,
      (item) =>
        `「${item.key}」(${item.file}) 缺 ${item.missing.join(',')} 多 ${item.extra.join(',')}`,
    ),
  );
});

test('源码里 t() 用到的 key 都有英文译文', () => {
  const report = collect();
  assert.equal(
    report.missingKeys.length,
    0,
    describe(report.missingKeys, (item) => `${item.file}:${item.line} ${item.key}`),
  );
});

test('界面中文全部接入 t()，非展示字符串登记在白名单', () => {
  const report = collect();
  const open = report.unwrapped.filter((item) => !item.allowed);
  assert.equal(
    open.length,
    0,
    describe(open, (item) => `${item.file}:${item.line} [${item.kind}] ${item.literal}`),
  );
});

test('白名单条目都还在被使用（不留失效条目）', () => {
  const report = collect();
  assert.equal(
    report.staleAllowlist.length,
    0,
    describe(report.staleAllowlist, (item) => `${item.file} ${item.literal}`),
  );
});

test('默认语言是中文，存储值非法时回落中文', () => {
  const { parseLanguage, DEFAULT_LANGUAGE } = load('i18n/language-store.ts', {
    zustand: {
      create: (init) =>
        init(
          () => {},
          () => undefined,
        ),
    },
    '@react-native-async-storage/async-storage': {
      default: { getItem: async () => null, setItem: async () => {} },
    },
  });
  assert.equal(DEFAULT_LANGUAGE, 'zh');
  assert.equal(parseLanguage(null), 'zh');
  assert.equal(parseLanguage(undefined), 'zh');
  assert.equal(parseLanguage('en'), 'en');
  assert.equal(parseLanguage('zh'), 'zh');
  assert.equal(parseLanguage('fr'), 'zh');
  assert.equal(parseLanguage(''), 'zh');
});

test('translate：中文回原文、英文查表、占位符替换、@语境消歧、缺表回落', () => {
  let language = 'en';
  const { translate, hasTranslation } = load('i18n/translate.ts', {
    './messages': {
      messages: {
        今日: 'Today',
        '约 {n} 分钟': 'About {n} min',
        记录: 'Records',
        '记录@verb': 'Log',
      },
    },
    './language-store': { useLanguageStore: { getState: () => ({ language }) } },
  });

  assert.equal(translate('今日'), 'Today');
  assert.equal(translate('约 {n} 分钟', { n: 5 }), 'About 5 min');
  assert.equal(translate('记录'), 'Records');
  assert.equal(translate('记录@verb'), 'Log');
  // 缺表回落中文原文，而不是空白
  assert.equal(translate('未登记的文案'), '未登记的文案');
  assert.equal(hasTranslation('今日'), true);
  assert.equal(hasTranslation('未登记的文案'), false);
  // 缺占位符参数时保留原样，不吞掉花括号
  assert.equal(translate('约 {n} 分钟'), 'About {n} min');

  language = 'zh';
  assert.equal(translate('今日'), '今日');
  assert.equal(translate('约 {n} 分钟', { n: 5 }), '约 5 分钟');
  // 中文模式去掉 @语境 后缀
  assert.equal(translate('记录@verb'), '记录');
});

test('日期格式跟随语言，但不改动时区语义', () => {
  let language = 'zh';
  const { dateLocale, localeFor } = load('i18n/format.ts', {
    './language-store': { useLanguageStore: { getState: () => ({ language }) } },
  });
  assert.equal(dateLocale(), 'zh-CN');
  assert.equal(localeFor('en'), 'en-US');
  language = 'en';
  assert.equal(dateLocale(), 'en-US');
});
