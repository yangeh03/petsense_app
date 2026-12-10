/**
 * 英文译文表：按领域分片，每个分片由负责该领域的协作者独占维护。
 *
 * 约定（`tools/check-i18n.cjs` 会强制检查）：
 * - key 是中文原文，可以带 `@语境` 后缀消歧；
 * - key 一律加引号：含全角标点（，？！（））的中文不是合法标识符；
 * - value 是英文，占位符 `{name}` 必须与 key 一一对应；
 * - 分片必须是纯静态对象字面量：不 import、不调用函数、不用模板字符串。
 */

import { enComponentsAgent } from './en.components-agent';
import { enComponentsCare } from './en.components-care';
import { enComponentsPlace } from './en.components-place';
import { enCore } from './en.core';
import { enRoutesCare } from './en.routes-care';
import { enRoutesSocial } from './en.routes-social';
import { enRoutesTabs } from './en.routes-tabs';
import { enServices } from './en.services';

export const messages: Record<string, string> = {
  ...enCore,
  ...enRoutesTabs,
  ...enRoutesCare,
  ...enRoutesSocial,
  ...enComponentsAgent,
  ...enComponentsCare,
  ...enComponentsPlace,
  ...enServices,
};
