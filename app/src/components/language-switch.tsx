import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage, useTranslation, type Language } from '@/i18n';

/** 语言名按各自语言显示，不随当前界面语言翻译。 */
const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
];

/** 中英文分段切换：选中项用品牌色，立即生效并持久化。 */
export function LanguageSwitch() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundSelected }]}>
      {LANGUAGE_OPTIONS.map((option) => {
        const selected = language === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => setLanguage(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${t('语言')}：${option.label}`}
            style={({ pressed }) => [
              styles.segment,
              selected && { backgroundColor: theme.tint },
              pressed && { opacity: 0.85 },
            ]}
          >
            <ThemedText
              type="smallBold"
              style={{ color: selected ? theme.onTint : theme.textSecondary }}
            >
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 2,
    gap: 2,
  },
  segment: {
    minHeight: 32,
    minWidth: 64,
    paddingHorizontal: Spacing.three,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
