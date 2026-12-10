/** 用仓库自带的 typescript 转译 TS 模块并在 vm 里执行（与 care-rules 测试同一手法）。 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const { i18nStub } = require('./i18n-stub.cjs');

function load(file, dependencies = {}) {
  const module = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', '..', 'src', file), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      module,
      exports: module.exports,
      // 被测模块 import '@/i18n' 时默认给中文桩，测试不必逐个声明。
      require: (name) => (name === '@/i18n' ? i18nStub : dependencies[name]),
      setTimeout,
      clearTimeout,
      setInterval: () => 0,
      clearInterval: () => {},
      Date,
      AbortController,
      URLSearchParams,
    },
  );
  return module.exports;
}

module.exports = { load, i18nStub };
