import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dateLocale, useTranslation, type TranslationParams } from '@/i18n';
import type { ReadingState } from '@/services/dashboard-readings';

type Translate = (key: string, params?: TranslationParams) => string;

/** 设备状态文案：模块级只放中文原文，翻译在渲染时按语境取。 */
function statusCopy(state: ReadingState, t: Translate): { title: string; detail: string } {
  if (state === 'unbound')
    return {
      title: t('档案已建立 · 下一步绑定项圈'),
      detail: t('输入项圈编码，让健康数据和它的档案关联起来。'),
    };
  if (state === 'waiting')
    return {
      title: t('已绑定 · 等待项圈上线'),
      detail: t('给项圈开机并确认已联网。收到数据后，这里会自动更新。'),
    };
  if (state === 'offline')
    return {
      title: t('项圈暂未在线'),
      detail: t('请确认项圈电量和网络。下方的历史趋势仍可查看。'),
    };
  if (state === 'measuring')
    return {
      title: t('项圈在线 · 等待有效采样'),
      detail: t('请确认传感器贴合，保持佩戴。暂未测到的体征显示为 --。'),
    };
  if (state === 'snapshot')
    return {
      title: t('项圈在线 · 最近一次采样'),
      detail: t('下方为最近记录，实时连接恢复后会持续更新。'),
    };
  return {
    title: t('正在接收实时数据'),
    detail: t('心率、血氧和体温来自已绑定的项圈。'),
  };
}

export function DeviceStatusCard({
  state,
  updatedAt,
  batteryPercent,
}: {
  state: ReadingState;
  updatedAt: string | null;
  batteryPercent: number | null;
}) {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const copy = statusCopy(state, t);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: state === 'unbound' ? theme.tintBackground : theme.backgroundElement },
      ]}
    >
      <ThemedText type="smallBold" style={{ color: state === 'live' ? theme.online : theme.text }}>
        {copy.title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {copy.detail}
      </ThemedText>
      {state === 'unbound' ? (
        <Pressable
          onPress={() => router.push('/setup')}
          style={[styles.button, { backgroundColor: theme.tint }]}
        >
          <ThemedText type="smallBold" style={{ color: theme.onTint }}>
            {t('绑定项圈')}
          </ThemedText>
        </Pressable>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {updatedAt
            ? t('最近同步 {time}', {
                time: new Date(updatedAt).toLocaleString(dateLocale(), {
                  month: 'numeric',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              })
            : t('尚未收到设备数据')}
          {batteryPercent !== null ? t(' · 电量 {battery}%', { battery: batteryPercent }) : ''}
        </ThemedText>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: 18, gap: Spacing.two },
  button: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
    marginTop: Spacing.one,
  },
});
