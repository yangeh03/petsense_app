import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { dateLocale, useTranslation } from '@/i18n';
import type { AgentWebSource } from '@/services/agent';

/** 核对时间（不含「核对」二字）：标签在组件里按当前语言拼。 */
function checkedTime(checkedAt: string): string {
  const date = new Date(checkedAt);
  if (!Number.isFinite(date.getTime())) return '';
  const format = new Intl.DateTimeFormat(dateLocale(), {
    timeZone: 'Asia/Shanghai',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return format.format(date);
}

export function WebSourceCard({ source }: { source: AgentWebSource }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  let url: URL;
  try {
    url = new URL(source.url);
  } catch {
    return <ThemedText type="small">{t('网页来源地址无效')}</ThemedText>;
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    return <ThemedText type="small">{t('网页来源地址无效')}</ThemedText>;
  }
  const title = source.title?.trim() || url.hostname;
  const checkedAt = checkedTime(source.checkedAt);
  const checked = checkedAt ? t('{time} 核对', { time: checkedAt }) : '';

  return (
    <View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('打开网页来源，{title}，{host}', {
          title,
          host: url.hostname,
        })}
        onPress={() => {
          setFailed(false);
          void Linking.openURL(url.href).catch(() => setFailed(true));
        }}
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
        ]}
      >
        <SymbolView
          name={{ ios: 'safari', android: 'language', web: 'language' }}
          tintColor={theme.tint}
          size={17}
        />
        <View style={styles.details}>
          <ThemedText type="smallBold" numberOfLines={2}>
            {title}
          </ThemedText>
          <View style={styles.meta}>
            <ThemedText type="small" themeColor="textSecondary">
              {checked ? `${url.hostname} ·` : url.hostname}
            </ThemedText>
            {checked ? (
              <ThemedText type="small" themeColor="textSecondary">
                {checked}
              </ThemedText>
            ) : null}
          </View>
        </View>
        <SymbolView
          name={{ ios: 'arrow.up.right', android: 'north_east', web: 'north_east' }}
          tintColor={theme.textSecondary}
          size={13}
        />
      </Pressable>
      {failed ? (
        <ThemedText type="small" accessibilityLiveRegion="polite">
          {t('暂时无法打开网页')}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  details: { flex: 1, minWidth: 0, gap: 2 },
  // 域名与「核对」时间各成一个整体：放不下时整段换行，不把「核对」拆到两行
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 4, alignItems: 'baseline' },
});
