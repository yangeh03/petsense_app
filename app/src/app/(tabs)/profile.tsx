import { AppIcon } from '@/components/ui/icon';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { DeviceCard } from '@/components/device-card';
import { LanguageSwitch } from '@/components/language-switch';
import StatusBarScrim from '@/components/status-bar-scrim';
import { FollowListModal } from '@/components/social/follow-list-modal';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Shadows, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { usePetChanges } from '@/hooks/use-pet-changes';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { absoluteUrl, fetchUserProfile } from '@/services/api';
import type { UserProfile } from '@/types/social';
import { speciesLabel } from '@/services/pet-profile';

/** 我的页：用户卡 + 三格统计 + 宠物列表（含电量/在线）+ 设备诊断入口。 */
export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const { user, loading, logout } = useAuth();
  const { enabled: demoEnabled } = useDemoMode();
  const [loadedProfile, setProfile] = useState<UserProfile | null>(null);
  const profile = loadedProfile?.id === user?.id ? loadedProfile : null;
  const sequence = useRef(0);
  const [profileError, setProfileError] = useState('');
  const [followKind, setFollowKind] = useState<'followers' | 'following' | null>(null);

  const load = useCallback(async () => {
    const current = ++sequence.current;
    if (!user) return;
    try {
      const data = await fetchUserProfile(user.id);
      if (current !== sequence.current) return;
      setProfile(data.profile);
      setProfileError('');
    } catch {
      if (current === sequence.current) setProfileError(t('宠物资料加载失败，点击重试'));
    }
  }, [user, t]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        sequence.current++;
      };
    }, [load]),
  );
  usePetChanges(load);

  const confirmLogout = () => {
    Alert.alert(t('退出登录'), t('确定要退出当前账号吗？'), [
      { text: t('取消'), style: 'cancel' },
      {
        text: t('退出'),
        style: 'destructive',
        onPress: () => void logout().then(() => setProfile(null)),
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.centerWrap, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.tint} />
      </View>
    );
  }

  if (!user) {
    return (
      <ScrollView style={[styles.scrollView, { backgroundColor: theme.background }]}>
        <ThemedView style={[styles.centerWrap, { paddingTop: insets.top + Spacing.four }]}>
          <ThemedText type="subtitle">{t('我的')}</ThemedText>
          <ThemedView type="backgroundElement" style={styles.guestCard}>
            <ThemedText style={styles.guestEmoji}>🐾</ThemedText>
            <ThemedText type="smallBold">{t('登录 PetSense')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.guestText}>
              {t('登录后可以添加宠物、发帖和别的宠物家长互动')}
            </ThemedText>
            <Pressable
              onPress={() => router.push('/login')}
              style={({ pressed }) => [
                styles.primaryButton,
                { backgroundColor: theme.tint },
                pressed && { opacity: 0.85 },
              ]}
            >
              <ThemedText type="smallBold" style={{ color: theme.onTint }}>
                {t('去登录 / 注册')}
              </ThemedText>
            </Pressable>
            {/* 未登录也要能切语言：默认英文，读不懂登录页时先切回中文。 */}
            <View style={styles.guestLanguage}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('语言')}
              </ThemedText>
              <LanguageSwitch />
            </View>
          </ThemedView>
          <DemoModeCard />
        </ThemedView>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={[styles.scrollView, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.contentContainer}
      >
        <ThemedView
          style={[
            styles.container,
            {
              paddingTop: insets.top + Spacing.four,
              paddingBottom: insets.bottom + BottomTabInset + Spacing.five,
            },
          ]}
        >
          {/* 用户卡 */}
          <ThemedView type="backgroundElement" style={styles.userCard}>
            <View style={[styles.userAvatar, { backgroundColor: theme.tintBackground }]}>
              <ThemedText style={{ fontSize: 32 }}>
                {profile?.avatarEmoji ?? user.avatarEmoji}
              </ThemedText>
            </View>
            <View style={styles.userTexts}>
              <ThemedText type="smallBold" style={styles.userName}>
                {profile?.displayName ?? user.displayName}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                @{user.username}
              </ThemedText>
            </View>
            <Pressable
              onPress={() => router.push('/profile-edit')}
              accessibilityLabel={t('编辑公开资料')}
            >
              <ThemedText type="small" style={{ color: theme.tintForeground }}>
                {t('编辑')}
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={confirmLogout}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('退出登录')}
            >
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {t('退出')}
              </ThemedText>
            </Pressable>
          </ThemedView>

          {/* 三格统计 */}
          <ThemedView type="backgroundElement" style={styles.statsRow}>
            <StatCell
              value={profile?.posts_count ?? 0}
              label={t('帖子')}
              onPress={() => router.push(`/user?id=${user.id}`)}
            />
            <StatCell
              value={profile?.followers ?? 0}
              label={t('粉丝')}
              onPress={() => setFollowKind('followers')}
            />
            <StatCell
              value={profile?.following ?? 0}
              label={t('关注')}
              onPress={() => setFollowKind('following')}
            />
          </ThemedView>

          {/* 新用户先看到宠物档案，再看到项圈和社区功能。 */}
          <View style={styles.sectionHeader}>
            <ThemedText type="smallBold">{t('宠物档案')}</ThemedText>
            {profile && profile.pets.length === 0 && (
              <Pressable onPress={() => router.push('/setup')}>
                <ThemedText type="small" style={{ color: theme.tintForeground }}>
                  {t('添加宠物')}
                </ThemedText>
              </Pressable>
            )}
          </View>
          {!!profileError && (
            <Pressable onPress={() => void load()}>
              <ThemedText type="small" style={{ color: theme.danger }}>
                {profileError}
              </ThemedText>
            </Pressable>
          )}
          {!profile && !profileError && <ActivityIndicator color={theme.tint} />}
          {(profile?.pets ?? []).map((pet) => (
            <Pressable
              key={pet.id}
              accessibilityRole="button"
              accessibilityLabel={t('管理 {name} 的宠物资料', { name: pet.name })}
              onPress={() => router.push('/pet')}
            >
              <ThemedView type="backgroundElement" style={styles.petCard}>
                <View style={[styles.petAvatar, { backgroundColor: theme.tintBackground }]}>
                  {pet.avatarImageUrl ? (
                    <Image
                      source={{ uri: absoluteUrl(pet.avatarImageUrl) }}
                      style={styles.petAvatarImage}
                      contentFit="cover"
                    />
                  ) : (
                    <ThemedText style={{ fontSize: 26 }}>{pet.avatar_emoji}</ThemedText>
                  )}
                </View>
                <View style={styles.petTexts}>
                  <ThemedText type="smallBold" style={styles.petName}>
                    {pet.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {speciesLabel(pet.species)} · {pet.breed || t('品种未填写')}
                  </ThemedText>
                  <ThemedText type="small" style={{ color: theme.tintForeground }}>
                    {t('查看与编辑资料')}
                  </ThemedText>
                </View>
                {pet.batteryPercent != null ? (
                  <View style={styles.petBattery}>
                    <View
                      style={[
                        styles.batteryDot,
                        { backgroundColor: pet.online ? theme.online : theme.textSecondary },
                      ]}
                    />
                    <ThemedText type="small" themeColor="textSecondary">
                      {pet.batteryPercent}%
                    </ThemedText>
                  </View>
                ) : null}
                <SymbolView
                  name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                  size={16}
                  tintColor={theme.textSecondary}
                />
              </ThemedView>
            </Pressable>
          ))}

          <View style={styles.sectionHeader}>
            <ThemedText type="smallBold">{t('项圈与连接')}</ThemedText>
          </View>
          {demoEnabled ? (
            <Pressable onPress={() => router.push('/monitor')} accessibilityRole="button">
              <ThemedView type="backgroundElement" style={styles.menuRow}>
                <ThemedText style={styles.menuLabel}>{t('演示项圈 · 在线')}</ThemedText>
                <AppIcon name="chevron-right" size={14} color={theme.textSecondary} />
              </ThemedView>
            </Pressable>
          ) : (
            <DeviceCard />
          )}
          <DemoModeCard />

          <View style={styles.sectionHeader}>
            <ThemedText type="smallBold">{t('伙伴')}</ThemedText>
          </View>
          <Pressable onPress={() => router.push('/assistant-settings')} accessibilityRole="button">
            <ThemedView type="backgroundElement" style={styles.menuRow}>
              <SymbolView
                name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                size={20}
                tintColor={theme.tint}
              />
              <ThemedText type="default" style={styles.menuLabel}>
                {t('助手设定')}
              </ThemedText>
              <AppIcon name="chevron-right" size={14} color={theme.textSecondary} />
            </ThemedView>
          </Pressable>
          <Pressable
            onPress={() => router.push('/notification-settings')}
            accessibilityRole="button"
          >
            <ThemedView type="backgroundElement" style={styles.menuRow}>
              <SymbolView
                name={{
                  ios: 'bell.badge',
                  android: 'notifications_active',
                  web: 'notifications_active',
                }}
                size={20}
                tintColor={theme.tint}
              />
              <ThemedText type="default" style={styles.menuLabel}>
                {t('通知推送')}
              </ThemedText>
              <AppIcon name="chevron-right" size={14} color={theme.textSecondary} />
            </ThemedView>
          </Pressable>

          <View style={styles.sectionHeader}>
            <ThemedText type="smallBold">{t('社区与内容')}</ThemedText>
          </View>
          <Pressable onPress={() => router.push('/social-inbox')} accessibilityRole="button">
            <ThemedView type="backgroundElement" style={styles.menuRow}>
              <SymbolView
                name={{ ios: 'bell', android: 'notifications_none', web: 'notifications_none' }}
                size={20}
                tintColor={theme.tint}
              />
              <ThemedText type="default" style={styles.menuLabel}>
                {t('互动通知')}
              </ThemedText>
              <AppIcon name="chevron-right" size={14} color={theme.textSecondary} />
            </ThemedView>
          </Pressable>
          <Pressable onPress={() => router.push('/bookmarks')} accessibilityRole="button">
            <ThemedView type="backgroundElement" style={styles.menuRow}>
              <SymbolView
                name={{ ios: 'bookmark', android: 'bookmark_border', web: 'bookmark_border' }}
                size={20}
                tintColor={theme.tint}
              />
              <ThemedText type="default" style={styles.menuLabel}>
                {t('我的收藏')}
              </ThemedText>
              <AppIcon name="chevron-right" size={14} color={theme.textSecondary} />
            </ThemedView>
          </Pressable>

          <View style={styles.sectionHeader}>
            <ThemedText type="smallBold">{t('设置')}</ThemedText>
          </View>
          <ThemedView type="backgroundElement" style={styles.menuRow}>
            <SymbolView
              name={{ ios: 'globe', android: 'language', web: 'language' }}
              size={20}
              tintColor={theme.tint}
            />
            <ThemedText type="default" style={styles.menuLabel}>
              {t('语言')}
            </ThemedText>
            <LanguageSwitch />
          </ThemedView>

          <View style={styles.sectionHeader}>
            <ThemedText type="smallBold">{t('实验与高级')}</ThemedText>
          </View>
          <Pressable onPress={() => router.push('/collect')} accessibilityRole="button">
            <ThemedView type="backgroundElement" style={styles.menuRow}>
              <AppIcon name="video-outline" size={20} color={theme.tint} />
              <ThemedText type="default" style={styles.menuLabel}>
                {t('录像标注与校准')}
              </ThemedText>
              <AppIcon name="chevron-right" size={14} color={theme.textSecondary} />
            </ThemedView>
          </Pressable>

          <FollowListModal
            visible={followKind !== null && profile !== null}
            userId={user.id}
            kind={followKind ?? 'followers'}
            onClose={() => setFollowKind(null)}
          />

          {/* 工程诊断保留，但不作为日常健康管理的主入口。 */}
          <Pressable onPress={() => router.push('/monitor')}>
            <ThemedView type="backgroundElement" style={styles.menuRow}>
              <AppIcon name="heart-pulse" size={20} color={theme.tint} />
              <ThemedText type="default" style={styles.menuLabel}>
                {t('设备诊断（高级）')}
              </ThemedText>
              <AppIcon name="chevron-right" size={14} color={theme.textSecondary} />
            </ThemedView>
          </Pressable>
        </ThemedView>
      </ScrollView>
      <StatusBarScrim />
    </View>
  );
}

function DemoModeCard() {
  const { enabled, setEnabled } = useDemoMode();
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <ThemedView type="backgroundElement" style={[styles.menuRow, styles.demoRow]}>
      <View style={styles.menuLabel}>
        <ThemedText type="smallBold">{t('演示模式')}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {enabled
            ? t('已开启，前往「今日」观看 Marni 的动作')
            : t('用模拟项圈体验动作识别与健康监测')}
        </ThemedText>
      </View>
      <Switch
        accessibilityLabel={t('演示模式')}
        value={enabled}
        onValueChange={setEnabled}
        trackColor={{ true: theme.tint }}
      />
    </ThemedView>
  );
}

function StatCell({
  value,
  label,
  onPress,
}: {
  value: number;
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.statCell} onPress={onPress} disabled={!onPress}>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  demoRow: { width: '100%', maxWidth: MaxContentWidth },
  scrollView: { flex: 1 },
  // 水平边距统一放在 contentContainer（滚动容器级），兼容各端渲染差异
  contentContainer: { paddingHorizontal: Spacing.four },
  // 宽屏内容居中由 container 的 maxWidth + alignSelf 完成
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.five,
    backgroundColor: 'transparent',
  },
  guestCard: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderRadius: 22,
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.two,
  },
  // 行高留出 emoji 字形的高度，否则爪印顶部会被行框裁掉
  guestEmoji: { fontSize: 42, lineHeight: 58 },
  guestText: { textAlign: 'center' },
  guestLanguage: {
    marginTop: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  primaryButton: {
    marginTop: Spacing.two,
    borderRadius: 16,
    paddingHorizontal: Spacing.five,
    paddingVertical: 10,
  },
  userCard: {
    width: '100%',
    borderRadius: 22,
    padding: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    boxShadow: Shadows.card,
  },
  userAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userTexts: { gap: 2, flexShrink: 1 },
  userName: { fontSize: 18 },
  statsRow: {
    width: '100%',
    flexDirection: 'row',
    borderRadius: 22,
    paddingVertical: Spacing.three,
    boxShadow: Shadows.card,
  },
  statCell: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 22, fontWeight: '700', lineHeight: 26 },
  sectionHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.one,
  },
  petCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: 18,
    padding: Spacing.three,
    boxShadow: Shadows.card,
  },
  petAvatarImage: { width: '100%', height: '100%' },
  aiButton: { padding: Spacing.one },
  petAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  petTexts: { gap: 2, flexShrink: 1 },
  petName: { fontSize: 16 },
  petBattery: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  batteryDot: { width: 8, height: 8, borderRadius: 4 },
  menuRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: 18,
    padding: Spacing.three,
  },
  menuLabel: { marginRight: 'auto' },
});
