import { SymbolView } from 'expo-symbols';
import { useEffect, useState, type ComponentProps } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation, type TranslationParams } from '@/i18n';
import { INBOX_SOURCE_LABEL, type InboxItem } from '@/services/agent-inbox';
import type { AlertEvent, AlertRuleId, AlertSeverity } from '@/types/alerts';

type SymbolName = ComponentProps<typeof SymbolView>['name'];
type Translate = (key: string, params?: TranslationParams) => string;

const RULE_ICON: Record<AlertRuleId, SymbolName> = {
  heartRateHigh: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  heartRateLow: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  bodyTempHigh: {
    ios: 'thermometer.high',
    android: 'device_thermostat',
    web: 'device_thermostat',
  },
  bodyTempLow: {
    ios: 'thermometer.low',
    android: 'device_thermostat',
    web: 'device_thermostat',
  },
  spo2Low: { ios: 'lungs.fill', android: 'air', web: 'air' },
  sensorOff: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  batteryLow: { ios: 'battery.25percent', android: 'battery_alert', web: 'battery_alert' },
  dataStale: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
};

/** 严重程度标签：模块级只放中文原文，翻译在渲染时按语境取。 */
function severityLabel(severity: AlertSeverity, t: Translate): string {
  if (severity === 'critical') return t('需要关注');
  if (severity === 'warning') return t('留意');
  return t('提示');
}

/** 通知中心抽屉：服务端收件箱 + 活跃本机告警，点击折叠（回稳后自动消失），不打断任何页面。 */
export function NotificationCenter({
  visible,
  alerts,
  inboxItems = [],
  serverInbox = false,
  onClose,
  onAcknowledge,
  onOpenInbox,
  onOpenInboxList,
}: {
  visible: boolean;
  alerts: AlertEvent[];
  inboxItems?: InboxItem[];
  serverInbox?: boolean;
  onClose: () => void;
  onAcknowledge: (ruleId: AlertRuleId) => void;
  onOpenInbox?: (id: number) => void;
  onOpenInboxList?: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [visible]);

  const severityColor = (severity: AlertSeverity) =>
    severity === 'critical' ? theme.danger : severity === 'warning' ? theme.warning : theme.info;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessible={false}>
        <Pressable
          accessible={false}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: theme.background, paddingBottom: insets.bottom + Spacing.three },
          ]}
          onPress={(event) => event.stopPropagation()}
        >
          <View style={styles.header}>
            <ThemedText type="subtitle" style={styles.title}>
              {t('通知')}
            </ThemedText>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('关闭通知中心')}
            >
              <SymbolView
                name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
                size={26}
                tintColor={theme.textSecondary}
              />
            </Pressable>
          </View>

          <ScrollView style={styles.list} contentContainerStyle={{ gap: Spacing.two }}>
            {serverInbox ? (
              <View style={styles.section}>
                <View style={styles.sectionHead}>
                  <ThemedText type="smallBold">{t('收件箱')}</ThemedText>
                  {onOpenInboxList ? (
                    <Pressable
                      onPress={onOpenInboxList}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={t('打开收件箱')}
                    >
                      <ThemedText type="small" themeColor="textSecondary">
                        {t('全部')}
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
                {inboxItems.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() => onOpenInbox?.(item.id)}
                    style={[styles.row, { backgroundColor: theme.backgroundElement }]}
                    accessibilityLabel={`${INBOX_SOURCE_LABEL[item.sourceKind]} ${item.title}`}
                  >
                    <View style={styles.texts}>
                      <ThemedText type="smallBold" numberOfLines={1}>
                        {item.title}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                        {INBOX_SOURCE_LABEL[item.sourceKind]} ·{' '}
                        {item.readAt ? t('已读') : t('未读')}
                      </ThemedText>
                    </View>
                    {!item.readAt ? (
                      <View style={[styles.dot, { backgroundColor: theme.tint }]} />
                    ) : null}
                  </Pressable>
                ))}
              </View>
            ) : null}

            {alerts.length === 0 && inboxItems.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>🐾</Text>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('暂时没有新通知')}
                </ThemedText>
              </View>
            ) : (
              <>
                {alerts.map((alert) => {
                  const color = severityColor(alert.severity);
                  return (
                    <Animated.View
                      key={alert.ruleId}
                      entering={FadeInDown.duration(180)}
                      exiting={FadeOut.duration(120)}
                    >
                      <Pressable
                        onPress={() => onAcknowledge(alert.ruleId)}
                        style={[styles.row, { backgroundColor: theme.backgroundElement }]}
                      >
                        <View style={[styles.iconDot, { backgroundColor: `${color}1F` }]}>
                          <SymbolView name={RULE_ICON[alert.ruleId]} size={17} tintColor={color} />
                        </View>
                        <View style={styles.texts}>
                          <ThemedText type="smallBold">
                            {alert.label}
                            {alert.detail ? ` · ${alert.detail}` : ''}
                          </ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {t('{severity} · 已持续 {duration}{state}', {
                              severity: severityLabel(alert.severity, t),
                              duration: formatDuration(now - alert.triggeredAt),
                              state: alert.acknowledged ? t(' · 已折叠') : t(' · 点击折叠'),
                            })}
                          </ThemedText>
                        </View>
                        {!alert.acknowledged && (
                          <View style={[styles.dot, { backgroundColor: color }]} />
                        )}
                      </Pressable>
                    </Animated.View>
                  );
                })}
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 12, 6, 0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    maxHeight: '72%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.three,
  },
  title: {
    fontSize: 22,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
  },
  emptyEmoji: {
    fontSize: 34,
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
  section: {
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: 16,
    padding: Spacing.three,
  },
  iconDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
