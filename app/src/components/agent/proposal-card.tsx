/**
 * W03 确认提案卡（agent-w03-spec.md §4.2）：档案候选的确认 / 拒绝 / 已处理状态。
 * pending → 「确认保存 / 不要」；confirmed / rejected / superseded → 终态只读。
 * 决策为确定性代码：响应带刷新后的 turn，按 id 覆盖伙伴 store（卡片状态即回执）。
 * 修改候选走自然语言回复（D2），卡片底部保留引导。
 */

import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation, type TranslationParams } from '@/i18n';
import { ApiError } from '@/services/api';
import { decideAgentProposal, type AgentProposal, type AgentTurn } from '@/services/agent';
import { useAgentChatStore } from '@/stores/agent-chat';

type Translate = (key: string, params?: TranslationParams) => string;

/** 409 响应体（§5）：带当前提案与其回合快照，App 按响应覆盖翻终态。 */
type DecisionConflict = { proposal?: AgentProposal; turn?: AgentTurn | null };

/** 生日按精度渲染（D1）：2023-09-10 / 约 2023 年 9 月 / 约 2023 年。 */
function birthLabel(fields: AgentProposal['fields'], t: Translate): string | null {
  if (!fields.birthDate) return null;
  const precision = fields.birthDatePrecision ?? 'day';
  const [year, month, day] = fields.birthDate.split('-');
  if (precision === 'year') return t('约 {year} 年', { year });
  if (precision === 'month') return t('约 {year} 年 {month} 月', { year, month: Number(month) });
  return `${year}-${month}-${day}`;
}

function proposalRows(
  fields: AgentProposal['fields'],
  t: Translate,
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (fields.name) rows.push({ label: t('名字'), value: fields.name });
  if (fields.birthDate) rows.push({ label: t('生日'), value: birthLabel(fields, t) ?? '' });
  if (fields.breed != null && 'breed' in fields)
    rows.push({ label: t('品种'), value: fields.breed || t('未填写') });
  if (fields.weightKg != null) {
    const date = fields.weightMeasuredOn;
    const raw = fields.weightRawText ? `（${fields.weightRawText}）` : '';
    rows.push({
      label: t('体重'),
      value: `${fields.weightKg} kg${raw}${date ? ` · ${date}` : ''}`,
    });
  }
  return rows;
}

/** W10 动作类候选（agent-w10-spec.md §2）：录音/日记/草稿各自的确认卡内容。 */
type W10KindMeta = { title: string; confirm: string; notice?: string };

function w10Meta(kind: string, t: Translate): W10KindMeta | undefined {
  if (kind === 'record_audio')
    return {
      title: t('远程录音确认'),
      confirm: t('确认录音'),
      notice: t('确认后才会向项圈发送录音指令；音频回传后在动作卡里播放。'),
    };
  if (kind === 'create_diary')
    return {
      title: t('运动日记确认'),
      confirm: t('确认生成'),
      notice: t('将使用宠物档案照片并由 PetGIF 生成海报，海报链接生成后可被公开访问。'),
    };
  if (kind === 'social_draft')
    return {
      title: t('社区草稿确认'),
      confirm: t('保存草稿'),
      notice: t('只保存为仅自己可见的草稿，不会发布；发布请在社区发布页手动完成。'),
    };
  return undefined;
}

function w10Rows(
  kind: string,
  fields: AgentProposal['fields'],
  t: Translate,
): { label: string; value: string }[] {
  if (kind === 'record_audio') {
    const rows = [
      { label: t('时长'), value: t('{seconds} 秒', { seconds: fields.durationSec ?? '—' }) },
    ];
    rows.push({
      label: t('项圈'),
      value: fields.deviceName || fields.deviceId || t('已绑定项圈'),
    });
    return rows;
  }
  if (kind === 'create_diary') {
    const minutes = Math.round((fields.walkingSeconds ?? 0) / 60);
    const rows = [{ label: t('日期'), value: fields.date ?? t('今天') }];
    rows.push({
      label: t('今日走动'),
      value:
        fields.steps != null
          ? t('约 {minutes} 分钟 · 估算 {steps} 步', {
              minutes,
              steps: fields.steps.toLocaleString(),
            })
          : t('约 {minutes} 分钟', { minutes }),
    });
    return rows;
  }
  if (kind === 'social_draft') {
    const rows = [{ label: t('文案'), value: fields.caption ?? '' }];
    if (fields.location) rows.push({ label: t('地点@draft'), value: fields.location });
    return rows;
  }
  return [];
}

export function ProposalCard({
  petId,
  proposal,
}: {
  petId: number | null;
  proposal: AgentProposal;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const applyTurn = useAgentChatStore((state) => state.applyTurn);

  const decide = async (action: 'confirm' | 'reject') => {
    if (busy || proposal.status !== 'pending' || petId == null) return;
    setBusy(true);
    setError('');
    try {
      const result = await decideAgentProposal(petId, proposal.id, action);
      if (result.turn) applyTurn(result.turn); // 决策后服务端重写 blocks 并推 turn；本地按 id 覆盖
    } catch (exc) {
      // 409（已被新版本替代 / 已处理过）：服务端已翻终态，按响应覆盖翻卡，不再提示可重试
      if (exc instanceof ApiError && exc.status === 409) {
        const conflict = exc.payload as DecisionConflict | undefined;
        if (conflict?.turn) {
          applyTurn(conflict.turn);
          return;
        }
      }
      setError(exc instanceof Error && exc.message ? exc.message : t('操作失败，请稍后再试'));
    } finally {
      setBusy(false);
    }
  };

  const w10 = w10Meta(proposal.kind, t);
  const rows = w10 ? w10Rows(proposal.kind, proposal.fields, t) : proposalRows(proposal.fields, t);
  const statusText =
    proposal.status === 'confirmed'
      ? w10
        ? t('已确认执行')
        : t('已写入档案')
      : proposal.status === 'rejected'
        ? t('已取消')
        : proposal.status === 'superseded'
          ? t('已有新候选')
          : null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View style={styles.head}>
        <SymbolView
          name={{ ios: 'square.and.pencil', android: 'edit_note', web: 'edit_note' }}
          tintColor={theme.tint}
          size={16}
        />
        <ThemedText type="smallBold" style={styles.headText}>
          {(w10 ? w10.title : t('档案修改建议')) +
            (proposal.version > 1 ? t('（第 {version} 版）', { version: proposal.version }) : '')}
        </ThemedText>
        {statusText ? (
          <ThemedText
            type="small"
            style={{
              color: proposal.status === 'confirmed' ? theme.onlineForeground : theme.textSecondary,
            }}
          >
            {statusText}
          </ThemedText>
        ) : null}
      </View>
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
      {proposal.status === 'pending' ? (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('确认保存档案修改')}
            disabled={busy}
            onPress={() => void decide('confirm')}
            style={[styles.primary, { backgroundColor: theme.tint, opacity: busy ? 0.6 : 1 }]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={theme.onTint} />
            ) : (
              <ThemedText type="smallBold" style={{ color: theme.onTint }}>
                {t('确认保存')}
              </ThemedText>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('拒绝这次档案修改')}
            disabled={busy}
            onPress={() => void decide('reject')}
            style={[styles.secondary, { borderColor: theme.backgroundSelected }]}
          >
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('不要')}
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
      {!!error && (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
          {t('。候选还在，可以再试。')}
        </ThemedText>
      )}
      {proposal.status === 'pending' ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('想改？直接回复消息说明，它会重新给你一版。')}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headText: { flex: 1 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  rowValue: { flex: 1, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: 8 },
  primary: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 18,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
