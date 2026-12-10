#!/usr/bin/env node
/**
 * 中英文覆盖检查。
 *
 * 硬性错误（任何模式都会让退出码为 1）：
 * 1. 源码里 `t('…')` / `translate('…')` 的 key 在英文译文表里找不到；
 * 2. 译文与 key 的占位符 `{name}` 不一致；
 * 3. 同一 key 在多个分片里译法不同。
 *
 * `--strict` 额外把「没接进 t() 的中文」算作错误：
 * 4. JSX 文本里的中文；
 * 5. 没包在 t() 里的中文字符串字面量。
 *    确实不该翻译的（服务端枚举、存储键、开发日志）登记在 tools/i18n-allowlist/*.json。
 *
 * 用法：node tools/check-i18n.cjs [--strict] [--quiet]
 */

const fs = require('node:fs');
const path = require('node:path');

const APP_ROOT = path.join(__dirname, '..');
const SRC = path.join(APP_ROOT, 'src');
const MESSAGES_DIR = path.join(SRC, 'i18n', 'messages');
const ALLOWLIST_DIR = path.join(__dirname, 'i18n-allowlist');

/** 生成物与译文表本身不参与扫描。 */
const EXCLUDED = ['src/i18n/messages', 'src/generated'];
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;
const PLACEHOLDER = /\{(\w+)\}/g;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

function relative(file) {
  return path.relative(APP_ROOT, file).split(path.sep).join('/');
}

/* ---------------------------------- 译文表 ---------------------------------- */

function parseChunk(file) {
  const text = fs.readFileSync(file, 'utf8');
  const header = /export const \w+[^=]*=\s*\{/.exec(text);
  if (!header) throw new Error(`${relative(file)}: 找不到 \`export const xxx = {\` 形式的静态对象`);
  if (/^\s*import\s/m.test(text)) throw new Error(`${relative(file)}: 分片不能 import`);
  const start = header.index + header[0].length - 1;
  const end = text.lastIndexOf('}');
  if (end <= start) throw new Error(`${relative(file)}: 对象没有闭合`);
  let value;
  try {
    // eslint-disable-next-line no-new-func
    value = new Function(`"use strict"; return (${text.slice(start, end + 1)});`)();
  } catch (error) {
    throw new Error(
      `${relative(file)}: 译文表必须是纯静态对象，且含标点或空格的 key 必须加引号（含全角标点的 key 不是合法标识符）——${error.message}`,
    );
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`${relative(file)}: 不是对象字面量`);
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'string')
      throw new Error(`${relative(file)}: key「${key}」的值不是字符串`);
  }
  return value;
}

function loadDictionary() {
  const files = fs
    .readdirSync(MESSAGES_DIR)
    .filter((name) => name.startsWith('en.') && name.endsWith('.ts'))
    .sort();
  const entries = new Map();
  const conflicts = [];
  for (const name of files) {
    const chunk = parseChunk(path.join(MESSAGES_DIR, name));
    for (const [key, value] of Object.entries(chunk)) {
      const previous = entries.get(key);
      if (previous && previous.value !== value)
        conflicts.push({ key, a: previous.file, b: name, values: [previous.value, value] });
      if (!previous) entries.set(key, { value, file: name });
    }
  }
  return { entries, conflicts, files };
}

function placeholders(text) {
  return new Set([...text.matchAll(PLACEHOLDER)].map((match) => match[1]));
}

/* ---------------------------------- 白名单 ---------------------------------- */

function loadAllowlist() {
  const allowed = new Map();
  if (!fs.existsSync(ALLOWLIST_DIR)) return allowed;
  for (const name of fs
    .readdirSync(ALLOWLIST_DIR)
    .filter((n) => n.endsWith('.json'))
    .sort()) {
    const file = path.join(ALLOWLIST_DIR, name);
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const entry of parsed.entries ?? []) {
      if (!entry.file || typeof entry.literal !== 'string' || !entry.reason)
        throw new Error(`tools/i18n-allowlist/${name}: 每条需要 file、literal、reason`);
      allowed.set(`${entry.file}\u0000${entry.literal}`, { ...entry, source: name });
    }
  }
  return allowed;
}

/* ---------------------------------- 扫描器 ---------------------------------- */

const REGEX_PRECEDING = new Set([
  '(',
  ',',
  '=',
  ':',
  '[',
  '!',
  '&',
  '|',
  '?',
  '{',
  '}',
  ';',
  '+',
  '-',
  '*',
  '%',
  '~',
  '^',
  '<',
  '>',
]);
const KEYWORD_BEFORE_REGEX =
  /(?:^|[^\w$.])(return|typeof|instanceof|in|of|case|do|else|yield|await)$/;

function scanTemplate(text, start) {
  const quasis = [];
  let value = '';
  let i = start + 1;
  while (i < text.length) {
    const char = text[i];
    if (char === '\\') {
      value += text[i + 1] ?? '';
      i += 2;
      continue;
    }
    if (char === '`') {
      quasis.push(value);
      return { end: i + 1, quasis };
    }
    if (char === '$' && text[i + 1] === '{') {
      quasis.push(value);
      value = '';
      let depth = 1;
      i += 2;
      while (i < text.length && depth > 0) {
        const inner = text[i];
        if (inner === '"' || inner === "'") {
          const quote = inner;
          i += 1;
          while (i < text.length && text[i] !== quote) i += text[i] === '\\' ? 2 : 1;
          i += 1;
          continue;
        }
        if (inner === '`') {
          i = scanTemplate(text, i).end;
          continue;
        }
        if (inner === '{') depth += 1;
        else if (inner === '}') depth -= 1;
        i += 1;
      }
      continue;
    }
    value += char;
    i += 1;
  }
  quasis.push(value);
  return { end: text.length, quasis };
}

function tokenize(text) {
  const tokens = [];
  let codeStart = 0;
  let i = 0;
  const pushCode = (end) => {
    if (end > codeStart) tokens.push({ type: 'code', start: codeStart, end });
  };
  const previousCodeChar = (from) => {
    for (let k = from - 1; k >= 0; k -= 1) {
      if (!/\s/.test(text[k])) return { char: text[k], index: k };
    }
    return { char: '', index: -1 };
  };
  while (i < text.length) {
    const char = text[i];
    if (char === '/' && text[i + 1] === '/') {
      pushCode(i);
      const newline = text.indexOf('\n', i);
      const end = newline === -1 ? text.length : newline;
      tokens.push({ type: 'comment', start: i, end });
      i = end;
      codeStart = i;
      continue;
    }
    if (char === '/' && text[i + 1] === '*') {
      pushCode(i);
      const close = text.indexOf('*/', i + 2);
      const end = close === -1 ? text.length : close + 2;
      tokens.push({ type: 'comment', start: i, end });
      i = end;
      codeStart = i;
      continue;
    }
    if (char === '"' || char === "'") {
      pushCode(i);
      let value = '';
      let j = i + 1;
      while (j < text.length) {
        const inner = text[j];
        if (inner === '\\') {
          value += text[j + 1] ?? '';
          j += 2;
          continue;
        }
        if (inner === char || inner === '\n') break;
        value += inner;
        j += 1;
      }
      tokens.push({ type: 'string', start: i, end: Math.min(j + 1, text.length), value });
      i = Math.min(j + 1, text.length);
      codeStart = i;
      continue;
    }
    if (char === '`') {
      pushCode(i);
      const template = scanTemplate(text, i);
      tokens.push({ type: 'template', start: i, end: template.end, quasis: template.quasis });
      i = template.end;
      codeStart = i;
      continue;
    }
    if (char === '/') {
      const previous = previousCodeChar(i);
      const isRegex =
        previous.char === '' ||
        REGEX_PRECEDING.has(previous.char) ||
        KEYWORD_BEFORE_REGEX.test(text.slice(Math.max(0, previous.index - 12), previous.index + 1));
      if (isRegex) {
        pushCode(i);
        let j = i + 1;
        let inClass = false;
        while (j < text.length) {
          const inner = text[j];
          if (inner === '\\') {
            j += 2;
            continue;
          }
          if (inner === '[') inClass = true;
          else if (inner === ']') inClass = false;
          else if (inner === '/' && !inClass) break;
          else if (inner === '\n') break;
          j += 1;
        }
        const end = Math.min(j + 1, text.length);
        tokens.push({ type: 'regex', start: i, end });
        i = end;
        codeStart = i;
        continue;
      }
    }
    i += 1;
  }
  pushCode(text.length);
  return tokens;
}

function lineOf(text, index) {
  let line = 1;
  for (let k = 0; k < index; k += 1) if (text[k] === '\n') line += 1;
  return line;
}

/** 字面量是不是 t() / translate() 的第一个参数。 */
function isTranslationArgument(text, start) {
  const before = text.slice(0, start).replace(/\s+$/, '');
  return /(?:^|[^\w$.])(t|translate)\($/.test(before);
}

function scanFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  const rel = relative(file);
  const keys = [];
  const unwrapped = [];
  for (const token of tokenize(text)) {
    if (token.type === 'string') {
      if (!CJK.test(token.value)) continue;
      if (isTranslationArgument(text, token.start))
        keys.push({ key: token.value, line: lineOf(text, token.start) });
      else
        unwrapped.push({ kind: 'literal', literal: token.value, line: lineOf(text, token.start) });
      continue;
    }
    if (token.type === 'template') {
      for (const quasi of token.quasis) {
        if (!CJK.test(quasi)) continue;
        if (isTranslationArgument(text, token.start))
          keys.push({ key: quasi, line: lineOf(text, token.start), template: true });
        else
          unwrapped.push({
            kind: 'template',
            literal: quasi.trim(),
            line: lineOf(text, token.start),
          });
      }
      continue;
    }
    if (token.type === 'code') {
      const segment = text.slice(token.start, token.end);
      for (const run of segment.match(/[^\s<>{}\n]+/g) ?? []) {
        if (!CJK.test(run)) continue;
        const offset = segment.indexOf(run);
        unwrapped.push({
          kind: 'jsx',
          literal: run,
          line: lineOf(text, token.start + (offset === -1 ? 0 : offset)),
        });
      }
    }
  }
  return { file: rel, keys, unwrapped };
}

/* ---------------------------------- 主流程 ---------------------------------- */

function collect() {
  const { entries, conflicts, files } = loadDictionary();
  const allowlist = loadAllowlist();
  const scanned = walk(SRC)
    .map(relative)
    .filter((rel) => !EXCLUDED.some((prefix) => rel.startsWith(prefix)))
    .sort()
    .map((rel) => scanFile(path.join(APP_ROOT, rel)));

  const missingKeys = [];
  const placeholderErrors = [];
  const unwrapped = [];
  const used = new Set();

  for (const [key, entry] of entries) {
    const keyPlaceholders = placeholders(key);
    const valuePlaceholders = placeholders(entry.value);
    const missing = [...keyPlaceholders].filter((name) => !valuePlaceholders.has(name));
    const extra = [...valuePlaceholders].filter((name) => !keyPlaceholders.has(name));
    if (missing.length || extra.length)
      placeholderErrors.push({ key, file: entry.file, missing, extra });
  }

  for (const file of scanned) {
    for (const { key, line, template } of file.keys) {
      const base = key.includes('@') ? key.slice(0, key.indexOf('@')) : key;
      if (entries.has(key)) used.add(key);
      else if (entries.has(base)) used.add(base);
      else missingKeys.push({ file: file.file, line, key, template: Boolean(template) });
    }
    for (const item of file.unwrapped) {
      const allowed = allowlist.get(`${file.file}\u0000${item.literal}`);
      unwrapped.push({ ...item, file: file.file, allowed: Boolean(allowed) });
    }
  }

  const unusedKeys = [...entries.keys()].filter((key) => !used.has(key)).sort();
  const staleAllowlist = [];
  const seenAllowed = new Set();
  for (const item of unwrapped) {
    if (!item.allowed) continue;
    seenAllowed.add(`${item.file}\u0000${item.literal}`);
  }
  for (const [id, entry] of allowlist) {
    if (!seenAllowed.has(id)) staleAllowlist.push(entry);
  }

  return {
    dictionaryFiles: files,
    entryCount: entries.size,
    conflicts,
    missingKeys,
    placeholderErrors,
    unwrapped,
    unusedKeys,
    staleAllowlist,
    scannedFileCount: scanned.length,
  };
}

function main() {
  const strict = process.argv.includes('--strict');
  const quiet = process.argv.includes('--quiet');
  const report = collect();
  const errors = [];

  for (const conflict of report.conflicts)
    errors.push(
      `key「${conflict.key}」在 ${conflict.a} 与 ${conflict.b} 译法不一致：${conflict.values.join(' / ')}`,
    );
  for (const item of report.missingKeys)
    errors.push(
      `${item.file}:${item.line} t('${item.key}') 没有英文译文${item.template ? '（模板字符串不能直接当 key）' : ''}`,
    );
  for (const item of report.placeholderErrors)
    errors.push(
      `${item.file} key「${item.key}」占位符不一致：译文缺少 ${item.missing.join(',') || '无'}，多出 ${item.extra.join(',') || '无'}`,
    );
  const openItems = report.unwrapped.filter((item) => !item.allowed);
  if (strict) {
    for (const item of openItems)
      errors.push(`${item.file}:${item.line} 中文未接入 t()（${item.kind}）：${item.literal}`);
  }

  if (!quiet) {
    console.log(
      `英文译文 ${report.entryCount} 条 / ${report.dictionaryFiles.length} 个分片；扫描 ${report.scannedFileCount} 个源文件`,
    );
    if (!strict && openItems.length)
      console.log(`未接入 t() 的中文 ${openItems.length} 处（加 --strict 视为错误）`);
    if (report.unusedKeys.length)
      console.log(`译文表里暂未被引用的 key ${report.unusedKeys.length} 条`);
    if (report.staleAllowlist.length)
      console.log(`白名单里已失效的条目 ${report.staleAllowlist.length} 条（源码里找不到了）`);
  }

  if (errors.length) {
    console.error(`\n✗ ${errors.length} 个问题：`);
    for (const message of errors.slice(0, 200)) console.error(`  - ${message}`);
    if (errors.length > 200) console.error(`  … 另有 ${errors.length - 200} 条`);
    process.exitCode = 1;
    return;
  }
  if (!quiet) console.log('✓ 中英文覆盖检查通过');
}

module.exports = { collect, loadDictionary, loadAllowlist, scanFile, tokenize };

if (require.main === module) main();
