import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation, type TranslationParams } from '@/i18n';
import { chartSegments, trendScale } from '@/services/observation-view';
import type { MetricKey, ObservationPeriod, Observations } from '@/types/observations';

type Translate = (key: string, params?: TranslationParams) => string;

const METRICS: { key: MetricKey; unit: string; decimals: number }[] = [
  { key: 'heartRate', unit: 'bpm', decimals: 0 },
  { key: 'spo2', unit: '%', decimals: 0 },
  { key: 'bodyTemp', unit: '℃', decimals: 1 },
];

/** 指标名：模块级只放中文原文，翻译在渲染时按语境取。 */
function metricName(key: MetricKey, t: Translate): string {
  if (key === 'heartRate') return t('心率');
  if (key === 'spo2') return t('血氧');
  return t('传感器温度');
}

/** 统计口径标签：平均 / 最低 / 最高。 */
function summaryName(key: 'avg' | 'min' | 'max', t: Translate): string {
  if (key === 'avg') return t('平均');
  if (key === 'min') return t('最低');
  return t('最高');
}

/** 时间范围标签：24 小时 / 7 天 / 30 天。 */
function periodName(period: ObservationPeriod, t: Translate): string {
  if (period === 'day') return t('24小时');
  if (period === 'week') return t('7天');
  return t('30天');
}

export function TrendPanel({
  data,
  period,
  onPeriod,
  busy,
}: {
  data: Observations | null;
  period: ObservationPeriod;
  onPeriod: (period: ObservationPeriod) => void;
  busy: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [metric, setMetric] = useState<MetricKey>('heartRate');
  const [selection, setSelection] = useState<{
    period: ObservationPeriod;
    metric: MetricKey;
    index: number;
  } | null>(null);
  const [width, setWidth] = useState(0);
  const config = METRICS.find((item) => item.key === metric)!;
  const validPeriod = data?.period === period;
  const values = validPeriod ? data.buckets.map((b) => b.metrics[metric].avg) : [];
  const points = values.filter((value): value is number => value !== null);
  const scale = trendScale(points, metric);
  const bottom = scale.min;
  const top = scale.max;
  const height = 148;
  const x = (index: number) => 36 + (index / Math.max(1, values.length - 1)) * (width - 48);
  const y = (value: number) => 12 + (1 - (value - bottom) / (top - bottom)) * (height - 24);
  const summary = validPeriod ? data.metrics[metric] : null;
  const selectedIndex =
    selection?.period === period && selection.metric === metric
      ? Math.min(selection.index, values.length - 1)
      : values.reduce<number>((last, value, index) => (value !== null ? index : last), 0);
  const selected = validPeriod ? data.buckets[selectedIndex] : null;
  const selectedMetric = selected?.metrics[metric];
  const moveSelection = (index: number) => setSelection({ period, metric, index });
  const axisDecimals = scale.decimals;
  return (
    <View style={[styles.panel, { backgroundColor: theme.backgroundElement }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.heading}
      >
        <View style={styles.titleGroup}>
          <ThemedText style={styles.title}>{t('健康趋势')}</ThemedText>
        </View>
        <ThemedText style={{ color: theme.tintForeground }}>{open ? '−' : '＋'}</ThemedText>
      </Pressable>
      {open && (
        <View style={styles.body}>
          <View style={styles.row}>
            {(['day', 'week', 'month'] as const).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: period === value }}
                onPress={() => onPeriod(value)}
                style={[
                  styles.chip,
                  { backgroundColor: period === value ? theme.tintBackground : theme.background },
                ]}
              >
                <ThemedText
                  type="smallBold"
                  style={{ color: period === value ? theme.tint : theme.textSecondary }}
                >
                  {periodName(value, t)}
                </ThemedText>
              </Pressable>
            ))}
          </View>
          <View style={styles.row}>
            {METRICS.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => setMetric(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: item.key === metric }}
                style={[
                  styles.metric,
                  { borderBottomColor: item.key === metric ? theme.tint : theme.backgroundElement },
                ]}
              >
                <ThemedText
                  type="small"
                  style={{ color: item.key === metric ? theme.text : theme.textSecondary }}
                >
                  {metricName(item.key, t)}
                </ThemedText>
              </Pressable>
            ))}
          </View>
          <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.chart}>
            {points.length && width > 0 ? (
              <Svg
                width={width}
                height={height}
                accessibilityLabel={t('{metric}历史均值，缺失时段断开', {
                  metric: metricName(config.key, t),
                })}
              >
                {[0, 1, 2].map((index) => (
                  <SvgText
                    key={`label-${index}`}
                    x={0}
                    y={16 + index * 62}
                    fill={theme.textSecondary}
                    fontSize={10}
                  >
                    {(top - ((top - bottom) * index) / 2).toFixed(axisDecimals)}
                  </SvgText>
                ))}
                {[0, 1, 2].map((index) => (
                  <Line
                    key={index}
                    x1={36}
                    x2={width}
                    y1={12 + index * 62}
                    y2={12 + index * 62}
                    stroke={theme.backgroundSelected}
                    strokeWidth={1}
                  />
                ))}
                {chartSegments(values).map((segment, index) => (
                  <Path
                    key={index}
                    d={segment
                      .map(
                        (point, pointIndex) =>
                          `${pointIndex ? 'L' : 'M'} ${x(point.index)} ${y(point.value)}`,
                      )
                      .join(' ')}
                    stroke={theme.tint}
                    strokeWidth={2.5}
                    fill="none"
                  />
                ))}
                {values.map(
                  (value, index) =>
                    value !== null && (
                      <Circle key={index} cx={x(index)} cy={y(value)} r={3} fill={theme.tint} />
                    ),
                )}
              </Svg>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {!validPeriod && busy ? t('正在加载趋势…') : t('这个时段还没有有效读数')}
              </ThemedText>
            )}
          </View>
          {validPeriod && (
            <View style={styles.axis}>
              {[0, Math.floor((data.buckets.length - 1) / 2), data.buckets.length - 1].map(
                (index) => (
                  <ThemedText key={index} type="small" themeColor="textSecondary">
                    {data.buckets[index].label}
                  </ThemedText>
                ),
              )}
            </View>
          )}
          {selected && (
            <View style={[styles.inspection, { backgroundColor: theme.background }]}>
              <View style={styles.axis}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('上一时段')}
                  disabled={selectedIndex <= 0}
                  onPress={() => moveSelection(selectedIndex - 1)}
                  style={styles.navigation}
                >
                  <ThemedText
                    style={{ color: selectedIndex <= 0 ? theme.textSecondary : theme.tint }}
                  >
                    {t('‹ 上一时段')}
                  </ThemedText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('下一时段')}
                  disabled={selectedIndex >= values.length - 1}
                  onPress={() => moveSelection(selectedIndex + 1)}
                  style={styles.navigation}
                >
                  <ThemedText
                    style={{
                      color: selectedIndex >= values.length - 1 ? theme.textSecondary : theme.tint,
                    }}
                  >
                    {t('下一时段 ›')}
                  </ThemedText>
                </Pressable>
              </View>
              <ThemedText type="smallBold">
                {selected.label} ·{' '}
                {selectedMetric?.avg === null
                  ? t('没有有效读数')
                  : `${selectedMetric?.avg?.toFixed(config.decimals)} ${config.unit}`}
              </ThemedText>
              {!!selectedMetric?.count && (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('该时段均值 · {count}个有效读数', { count: selectedMetric.count })}
                </ThemedText>
              )}
            </View>
          )}
          {summary && summary.count > 0 && (
            <View style={styles.stats}>
              {(['avg', 'min', 'max'] as const).map((key) => (
                <View key={key} style={styles.stat}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {summaryName(key, t)}
                  </ThemedText>
                  <ThemedText type="smallBold">
                    {summary[key]?.toFixed(config.decimals)}{' '}
                    <ThemedText type="small">{config.unit}</ThemedText>
                  </ThemedText>
                </View>
              ))}
            </View>
          )}
          <ThemedText type="small" themeColor="textSecondary">
            {period === 'day' ? t('小时均值') : t('日均值')}
            {summary?.count ? t(' · {count}个有效读数', { count: summary.count }) : ''}
          </ThemedText>
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  panel: { borderRadius: 22, padding: 20 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleGroup: { gap: 4, flexShrink: 1 },
  title: { fontSize: 18, fontWeight: '700' },
  body: { gap: 14, marginTop: 20 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  metric: { paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 2 },
  chart: { height: 148, justifyContent: 'center', alignItems: 'center' },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  stats: { flexDirection: 'row', gap: 12 },
  inspection: { padding: 12, borderRadius: 12, gap: 6 },
  navigation: { paddingVertical: 8 },
  stat: { flex: 1, gap: 4 },
});
