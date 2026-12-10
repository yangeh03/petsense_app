/**
 * W11 个人变化卡（personal_change 块）：冻结证据的可展开展示。
 *
 * 服务端在交付时冻结样本窗口、基线版本与修订号、分位数、实际值与方向（D6），
 * 本卡按原证据展示，不重算比较；旧客户端无此块时按 blocks 内 text 块可读降级。
 */

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { evidenceRows, type AgentChangeEvidence } from '@/services/agent-change';

export function ChangeCard({ change }: { change: AgentChangeEvidence }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const rows = evidenceRows(change);
  // 行标签由服务层负责翻译：这里按中文标识取值，服务层若已译成英文同样认。
  const actual =
    rows.find((row) => row.label === '实际' || row.label === t('实际'))?.value ?? t('无数据');
  const compare = rows.find((row) => row.label === '对比' || row.label === t('对比'))?.value ?? '';
  const direction = change.direction;
  const tint =
    direction === 'above' ? theme.tint : direction === 'below' ? theme.warning : theme.text;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View style={styles.head}>
        <SymbolView
          name={{ ios: 'chart.line.uptrend.xyaxis', android: 'show_chart', web: 'show_chart' }}
          tintColor={tint}
          size={16}
          style={styles.headIcon}
        />
        <View style={styles.headBody}>
          <ThemedText type="smallBold">
            {change.dimension ?? t('个人变化')}
            {change.slotLabel ? ` · ${change.slotLabel}` : ''}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {change.date} · {t('实际')} {actual} · {compare}
          </ThemedText>
        </View>
      </View>
      {expanded ? (
        <View style={styles.rows}>
          {rows.map((row) => (
            <View key={row.label} style={styles.row}>
              <ThemedText type="small" themeColor="textSecondary">
                {row.label}
              </ThemedText>
              <ThemedText type="small" style={styles.rowValue}>
                {row.value}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={expanded ? t('收起证据') : t('展开证据')}
        onPress={() => setExpanded(!expanded)}
        style={styles.toggle}
      >
        <ThemedText type="small" style={{ color: theme.tintForeground }}>
          {expanded ? t('收起证据') : t('为什么这么说？看证据')}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 8 },
  // 图标贴标题行（与关怀卡一致），不悬在标题与明细两行之间
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  headIcon: { marginTop: 1 },
  headBody: { flex: 1, gap: 2 },
  rows: { gap: 4 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  rowValue: { flex: 1, textAlign: 'right' },
  toggle: { alignSelf: 'flex-start' },
});
