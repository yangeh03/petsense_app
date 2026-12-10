const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { i18nStub } = require('./helpers/i18n-stub.cjs');

/**
 * 服务层现在依赖 @/i18n，这里用 vm 加载（别名由中文模式 i18n 桩顶上）。
 *
 * 保留同一个上下文：测试里造的 TypeError / Error 与被测模块同属一个 realm，
 * instanceof 才成立（vm 里的对象原型与主 realm 不同）。
 */
function load(file) {
  const module = { exports: {} };
  const context = {
    module,
    exports: module.exports,
    require: (name) => (name === '@/i18n' ? i18nStub : undefined),
  };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    context,
  );
  return { exports: module.exports, context };
}

/** vm 里造出来的对象原型与主 realm 不同，比较前先归一化（与 today-dashboard 测试同一手法）。 */
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

const petProfileModule = load('services/pet-profile.ts');
const profile = petProfileModule.exports;
const events = load('services/pet-profile-events.ts').exports;
const vmError = (source) => vm.runInContext(source, petProfileModule.context);
const pet = {
  id: 1,
  name: '小派',
  species: 'dog',
  breed: '',
  avatar_emoji: '🐶',
  avatar_template_id: 'marni',
  avatarImageUrl: '/uploads/original.png',
};

test('profile names use Unicode code points and reject blank or long breed', () => {
  const draft = profile.createPetDraft(pet);
  assert.equal(profile.validatePetDraft({ ...draft, name: '🐶'.repeat(20) }).name, undefined);
  assert.ok(profile.validatePetDraft({ ...draft, name: '🐶'.repeat(21) }).name);
  assert.ok(profile.validatePetDraft({ ...draft, name: '  ' }).name);
  assert.ok(profile.validatePetDraft({ ...draft, breed: '中'.repeat(41) }).breed);
  assert.ok(profile.validatePetDraft({ ...draft, species: 'bird' }).species);
});
test('editing other fields preserves an existing photo; whitespace alone is not dirty', () => {
  const draft = profile.createPetDraft(pet);
  assert.equal(profile.isPetDraftDirty(pet, { ...draft, name: ' 小派 ' }), false);
  assert.equal(profile.isPetDraftDirty(pet, { ...draft, name: '小团子' }), true);
  assert.deepEqual(plain(profile.buildPetUpdate({ ...draft, name: ' 小团子 ' })), {
    name: '小团子',
    breed: '',
    species: 'dog',
    avatarEmoji: '🐶',
    avatarMode: 'keep',
    avatarTemplateId: 'marni',
    birthDate: null,
  });
});
test('birthday accepts precision-aware inputs; labels and age follow precision', () => {
  const draft = profile.createPetDraft(pet);
  assert.equal(
    profile.validatePetDraft({ ...draft, birthDate: '2023-09-10' }).birthDate,
    undefined,
  );
  assert.equal(profile.validatePetDraft({ ...draft, birthDate: '2023-09' }).birthDate, undefined);
  assert.equal(profile.validatePetDraft({ ...draft, birthDate: '2023' }).birthDate, undefined);
  assert.ok(profile.validatePetDraft({ ...draft, birthDate: '2024-13' }).birthDate);
  assert.ok(profile.validatePetDraft({ ...draft, birthDate: '1800' }).birthDate);
  assert.ok(profile.validatePetDraft({ ...draft, birthDate: '20230910' }).birthDate);
  assert.equal(
    profile.birthLabel({ birthDate: '2023-09-10', birthDatePrecision: 'day' }),
    '2023-09-10',
  );
  assert.equal(
    profile.birthLabel({ birthDate: '2023-09-01', birthDatePrecision: 'month' }),
    '约 2023 年 9 月',
  );
  assert.equal(
    profile.birthLabel({ birthDate: '2023-01-01', birthDatePrecision: 'year' }),
    '约 2023 年',
  );
  assert.equal(profile.birthLabel({}), '未填写');
  assert.match(
    profile.ageLabel({ birthDate: '2023-09-10', birthDatePrecision: 'day' }) ?? '',
    /^\d+ 岁$/,
  );
  assert.match(
    profile.ageLabel({ birthDate: '2023-01-01', birthDatePrecision: 'year' }) ?? '',
    /^约 \d+ 岁$/,
  );
  assert.equal(profile.ageLabel({}), null);
  assert.equal(profile.isPetDraftDirty(pet, { ...draft, birthDate: '2023' }), true);
  assert.equal(profile.buildPetUpdate({ ...draft, birthDate: ' 2023-09 ' }).birthDate, '2023-09');
});
test('photo selection and switching to emoji are explicit mutations', () => {
  const draft = profile.createPetDraft(pet);
  assert.equal(profile.isPetDraftDirty(pet, { ...draft, avatarMode: 'emoji' }), true);
  const photo = { uri: 'file:///pet.png', name: 'pet.png', type: 'image/png' };
  assert.equal(profile.buildPetUpdate({ ...draft, avatarMode: 'photo', photo }).photo, photo);
  assert.ok(profile.validatePetDraft({ ...draft, avatarMode: 'photo', photo: null }).avatar);
  assert.equal(profile.buildPetUpdate({ ...draft, avatarMode: 'emoji', photo }).photo, undefined);
});
test('template selection participates in dirty checks and persists independently of photo and PetGIF ID', () => {
  const draft = profile.createPetDraft(pet);
  assert.equal(draft.avatarTemplateId, 'marni');
  assert.equal(profile.isPetDraftDirty(pet, { ...draft, avatarTemplateId: null }), true);
  assert.equal(profile.isPetDraftDirty(pet, { ...draft, avatarTemplateId: 'marni' }), false);
  assert.equal(
    profile.buildPetUpdate({ ...draft, avatarTemplateId: 'donggua' }).avatarTemplateId,
    'donggua',
  );
});
test('species labels are localized without guessing missing values', () => {
  assert.equal(profile.speciesLabel('dog'), '狗狗');
  assert.equal(profile.speciesLabel('cat'), '猫咪');
  assert.equal(profile.speciesLabel('rabbit'), '兔子');
  assert.equal(profile.speciesLabel('unknown'), '宠物');
});
test('network save failures have a useful Chinese message while server validation is preserved', () => {
  assert.equal(
    profile.petSaveError(vmError('new TypeError("Failed to fetch")')),
    '网络连接失败，请检查网络后重试',
  );
  assert.equal(profile.petSaveError(vmError('new Error("图片无法读取")')), '图片无法读取');
  assert.equal(profile.petSaveError(null), '保存失败，请稍后重试');
});
test('profile invalidation is account scoped and unsubscribe stops updates', () => {
  let mine = 0;
  let other = 0;
  const unsubscribe = events.subscribePetChanges(1, () => {
    mine++;
  });
  const stopOther = events.subscribePetChanges(2, () => {
    other++;
  });
  events.notifyPetChanged(1);
  assert.equal(mine, 1);
  assert.equal(other, 0);
  unsubscribe();
  events.notifyPetChanged(1);
  assert.equal(mine, 1);
  stopOther();
});
