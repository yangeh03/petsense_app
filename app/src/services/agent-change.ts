/**
 * W11 个人变化合流（agent-w11-spec.md）：确认选择与冻结证据的展示口径。
 *
 * 纯函数模块（不依赖 React）：确认卡的两项基线选择、冻结证据的展示行与来源下钻
 * 文案，便于单测覆盖，也便于卡片与详情页共用同一口径。
 */

import { t } from '@/i18n';

export type AgentBaselineStrategy = 'fact_first' | 'wait_baseline';

export type AgentChangeRange = { p10?: number; p50?: number; p90?: number } | null;

/** 服务端冻结的个人比较证据（D6）：样本窗口、版本与修订号、分位数、实际值与方向。 */
export type AgentChangeEvidence = {
  evidenceId: string;
  feature: string;
  dimension?: string | null;
  metric?: string | null;
  unit?: string | null;
  date: string;
  slot: number;
  slotLabel?: string | null;
  slotStartAt?: string | null;
  slotEndAt?: string | null;
  value?: number | null;
  coverageSeconds?: number | null;
  coverageMinutes?: number | null;
  samples?: number | null;
  sampleStartDay?: string | null;
  sampleEndDay?: string | null;
  version?: string | null;
  revision?: number | null;
  range?: AgentChangeRange;
  direction?: 'above' | 'below' | null;
};

/**
 * 两项基线策略的选项文案。label / hint 用 getter，读取时才按当前语言取译文
 * （放在模块顶层求值会把语言冻结在加载那一刻）。
 */
export const BASELINE_STRATEGY_OPTIONS: {
  value: AgentBaselineStrategy;
  label: string;
  hint: string;
}[] = [
  {
    value: 'wait_baseline',
    get label() {
      return t('等基线就绪');
    },
    get hint() {
      return t('基线够了再开始跟平时比较');
    },
  },
  {
    value: 'fact_first',
    get label() {
      return t('先记录绝对事实');
    },
    get hint() {
      return t('先记事实，不做个人比较');
    },
  },
];

/** 基线未就绪时，确认卡必须由主人明确选择（缺少选择不静默生效）。 */
export function requiresStrategyChoice(
  plan:
    | {
        baselineStrategyChoiceRequired?: boolean;
      }
    | null
    | undefined,
): boolean {
  return !!plan?.baselineStrategyChoiceRequired;
}

export function strategyLabel(strategy: AgentBaselineStrategy | null | undefined): string {
  if (strategy === 'wait_baseline') return t('等基线就绪');
  if (strategy === 'fact_first') return t('先记录绝对事实');
  return t('未选择');
}

export function directionLabel(direction: 'above' | 'below' | null | undefined): string {
  if (direction === 'above') return t('高于平时范围');
  if (direction === 'below') return t('低于平时范围');
  return t('在平时范围内');
}

/** 指标数值按单位展示：走动=分钟，声音=次数。 */
export function formatMetricValue(evidence: AgentChangeEvidence): string {
  if (evidence.value == null) return t('无数据');
  if (evidence.unit === 'count') return t('{count} 次', { count: evidence.value });
  return t('{minutes} 分钟', { minutes: Math.round((evidence.value / 60) * 10) / 10 });
}

export function formatRangeValue(range: AgentChangeRange | undefined, unit?: string | null) {
  if (!range || range.p10 == null || range.p90 == null) return '—';
  const fmt = (value: number) =>
    unit === 'count'
      ? t('{count} 次', { count: value })
      : t('{minutes} 分钟', { minutes: Math.round((value / 60) * 10) / 10 });
  return `${fmt(range.p10)} – ${fmt(range.p90)}`;
}

/** 冻结证据的展示行（顺序固定，便于视觉走查比对）。 */
export function evidenceRows(evidence: AgentChangeEvidence): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  rows.push({
    label: t('时段'),
    value: evidence.slotLabel || t('时段 {slot}', { slot: evidence.slot }),
  });
  rows.push({ label: t('实际'), value: formatMetricValue(evidence) });
  rows.push({ label: t('平时范围'), value: formatRangeValue(evidence.range, evidence.unit) });
  rows.push({
    label: t('对比'),
    value: t('{direction}（覆盖 {minutes} 分钟）', {
      direction: directionLabel(evidence.direction),
      minutes: evidence.coverageMinutes ?? 0,
    }),
  });
  if (evidence.sampleStartDay || evidence.sampleEndDay) {
    rows.push({
      label: t('样本'),
      value: t('{start} – {end}（{days} 天）', {
        start: evidence.sampleStartDay ?? '?',
        end: evidence.sampleEndDay ?? '?',
        days: evidence.samples ?? 0,
      }),
    });
  }
  if (evidence.version) {
    rows.push({
      label: t('基线版本'),
      value:
        evidence.revision != null
          ? t('{version}（第 {revision} 次重算）', {
              version: evidence.version,
              revision: evidence.revision,
            })
          : evidence.version,
    });
  }
  return rows;
}

/** 来源下钻的时段范围（App 用它定位到对应记录）。 */
export function evidenceWindow(evidence: AgentChangeEvidence): {
  startAt: string | null;
  endAt: string | null;
} {
  return { startAt: evidence.slotStartAt ?? null, endAt: evidence.slotEndAt ?? null };
}

/** 降级回信卡的标题：带核对结果时说「说明未完成」，而不是「未完成评估」。 */
export function degradedLetterLabel(hasEvidence: boolean): string {
  return hasEvidence ? t('委托回信（说明未完成）') : t('委托回信（未完成评估）');
}

/**
 * 降级回信卡片的说明。带核对结果时与正文一致：完整说明没写成，但下面的时段结果是
 * 按个人基线核对出的事实；没有核对结果时才是「只包含覆盖与缺口说明」。
 */
export function degradedLetterNotice(hasEvidence: boolean): string {
  return hasEvidence
    ? t(
        '下面的时段结果是按它的个人基线核对出的事实，只针对已观测时段，不代表它的整体状态正常或异常。',
      )
    : t('这封回信未完成评估，只包含覆盖与缺口说明，不代表它的状态正常或异常。');
}
