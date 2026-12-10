import { Image } from 'expo-image';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { SymbolView } from 'expo-symbols';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { usePetChanges } from '@/hooks/use-pet-changes';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { fetchPets } from '@/services/api';
import { publishPost, stagePost } from '@/services/social-publish';
import {
  dismissAgentSocialDraft,
  fetchAgentSocialDraft,
  type AgentSocialDraft,
} from '@/services/agent';
import { downloadDiaryPoster } from '@/services/exercise-diary';
import { getDiaryJob } from '@/services/petgif';
import { normalizeForUpload } from '@/services/normalize-image';
import type { SocialPet } from '@/types/social';

/**
 * 创建页（底部弹层）：只负责发布社区动态。
 * 布局约定：sheet 撑满 → 内容统一 640 上限 + alignSelf 居中 + 水平边距 20，
 * 控件全部 width:'100%'，杜绝宽度收缩差异导致的贴边与横向拖动。
 */
export default function CreateScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ diaryJobId?: string }>();
  const diaryJobId =
    typeof params.diaryJobId === 'string' && /^[a-f0-9-]{36}$/.test(params.diaryJobId)
      ? params.diaryJobId
      : undefined;

  return (
    <KeyboardAvoidingView
      style={[styles.sheet, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* 头部：关闭 + 明确的发布任务。宠物资料从“我的”进入。 */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel={t('关闭')}>
          <SymbolView
            name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
            size={26}
            tintColor={theme.textSecondary}
          />
        </Pressable>
        <ThemedText type="smallBold">{t('发布动态')}</ThemedText>
        <View style={{ width: 26 }} />
      </View>

      {!user ? (
        <ScrollView contentContainerStyle={styles.form}>
          <View style={styles.loginGuide}>
            <ThemedText style={{ fontSize: 40 }}>🔐</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('登录后可以发布动态并与其他宠物家长互动')}
            </ThemedText>
            <Pressable
              onPress={() => router.push('/login')}
              style={[styles.primaryButton, { backgroundColor: theme.tint }]}
            >
              <ThemedText type="smallBold" themeColor="onTint">
                {t('去登录')}
              </ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <PostForm key={`${user.id}:${diaryJobId ?? 'community'}`} diaryJobId={diaryJobId} />
      )}
    </KeyboardAvoidingView>
  );
}

function PostForm({ diaryJobId }: { diaryJobId?: string }) {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [images, setImages] = useState<{ uri: string; name: string; type: string }[]>([]);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [audience, setAudience] = useState<'public' | 'followers'>('public');
  const [draftReady, setDraftReady] = useState(false);
  const [mutationId, setMutationId] = useState('');
  const [pets, setPets] = useState<SocialPet[]>([]);
  const [petId, setPetId] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // W10 私有社区草稿槽：服务端独立保存，与本页手写草稿互不影响（D2）
  // 草稿按宠物存放，切换宠物时不显示上一只宠物的助手草稿
  const [agentDraftState, setAgentDraftState] = useState<{
    petId: number;
    draft: AgentSocialDraft | null;
  } | null>(null);
  const [agentDraftTick, setAgentDraftTick] = useState(0);
  const { user } = useAuth();
  const draftKey = `petsense.community.draft.${user?.id ?? 'guest'}${diaryJobId ? `.diary.${diaryJobId}` : ''}`;
  const draftDirectory =
    Platform.OS === 'web'
      ? null
      : new Directory(
          Paths.document,
          diaryJobId ? 'diary-post-drafts' : 'community-drafts',
          String(user?.id ?? 'guest'),
          ...(diaryJobId ? [diaryJobId] : []),
        );

  useEffect(() => {
    let active = true;
    let webPoster: string | undefined;
    const initialize = async () => {
      if (!diaryJobId) return;
      const job = await getDiaryJob(diaryJobId);
      if (job.status !== 'completed' || job.posterUrl !== `/exercise-diaries/poster/${diaryJobId}`)
        throw new Error('日记海报不可用');
      const directory = new Directory(
        Paths.document,
        'diary-post-drafts',
        String(user?.id ?? 'guest'),
        diaryJobId,
      );
      if (Platform.OS !== 'web') directory.create({ idempotent: true, intermediates: true });
      const uri = await downloadDiaryPoster(
        diaryJobId,
        Platform.OS === 'web' ? undefined : new File(directory, 'diary.png'),
      );
      if (Platform.OS === 'web') {
        if (!active) URL.revokeObjectURL(uri);
        else webPoster = uri;
      }
      if (!active) return;
      setPetId(job.petId);
      setImages([{ uri, name: 'diary.png', type: 'image/png' }]);
    };
    void AsyncStorage.getItem(draftKey)
      .then(async (value) => {
        if (!active) return;
        if (!value || (diaryJobId && Platform.OS === 'web')) await initialize();
        if (!active || !value) return;
        const saved = JSON.parse(value) as {
          caption?: string;
          location?: string;
          petId?: number | null;
          audience?: 'public' | 'followers';
          mutationId?: string;
          images?: { uri: string; name: string; type: string }[];
        };
        setCaption(saved.caption ?? '');
        setLocation(saved.location ?? '');
        setPetId(saved.petId ?? null);
        setAudience(saved.audience ?? 'public');
        if (saved.mutationId) setMutationId(saved.mutationId);
        if (Platform.OS !== 'web' && saved.images?.length) {
          const available = saved.images.filter((item) => new File(item.uri).exists);
          setImages(available);
          if (available.length !== saved.images.length)
            setError(t('部分草稿照片已丢失，请重新选择。'));
        }
      })
      .catch(() => setError(t('草稿读取失败，请稍后重试。')))
      .finally(() => {
        if (active) setDraftReady(true);
      });
    return () => {
      active = false;
      if (webPoster) URL.revokeObjectURL(webPoster);
    };
  }, [diaryJobId, draftKey, user?.id, t]);

  useEffect(() => {
    if (!draftReady) return;
    void AsyncStorage.setItem(
      draftKey,
      JSON.stringify({
        caption,
        location,
        petId,
        audience,
        mutationId,
        images: Platform.OS === 'web' ? [] : images,
      }),
    ).catch(() => setError(t('草稿保存失败，请检查设备存储空间。')));
  }, [draftKey, draftReady, caption, location, petId, audience, mutationId, images, t]);
  const sequence = useRef(0);
  const loadPets = useCallback(async () => {
    const current = ++sequence.current;
    if (!user) return;
    try {
      const data = await fetchPets();
      if (current !== sequence.current) return;
      setPets(data.pets);
      setPetId((selected) =>
        data.pets.some((pet) => pet.id === selected) ? selected : (data.pets[0]?.id ?? null),
      );
    } catch {
      /* 下次进入页面或资料更新后重试，不阻断发帖。 */
    }
  }, [user]);
  usePetChanges(loadPets);
  useFocusEffect(
    useCallback(() => {
      void loadPets();
      return () => {
        sequence.current++;
      };
    }, [loadPets]),
  );

  // W10：按选中宠物加载私有草稿（日记海报流程不加载，独立槽不触碰手写草稿）
  useEffect(() => {
    if (!user || diaryJobId || !petId) return;
    let active = true;
    fetchAgentSocialDraft(petId)
      .then((data) => {
        if (active) setAgentDraftState({ petId, draft: data.draft });
      })
      .catch(() => {
        // 加载失败不阻断发布，仅少一个可选入口
        if (active) setAgentDraftState({ petId, draft: null });
      });
    return () => {
      active = false;
    };
  }, [user, diaryJobId, petId, agentDraftTick]);

  const agentDraft =
    agentDraftState && agentDraftState.petId === petId ? agentDraftState.draft : null;

  const removeAgentDraft = async () => {
    if (!petId) return;
    const target = petId;
    setAgentDraftState((current) =>
      current && current.petId === target ? { ...current, draft: null } : current,
    );
    try {
      await dismissAgentSocialDraft(target);
    } catch {
      setAgentDraftTick((tick) => tick + 1); // 移除失败则重新拉取还原
    }
  };

  const pickImages = async (camera: boolean) => {
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setError(t('需要相机权限才能拍照'));
          return;
        }
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.8,
            allowsMultipleSelection: true,
            selectionLimit: 10 - images.length,
          });
      const picked = (result.assets ?? []).filter((asset) => !!asset.uri);
      if (picked.length) {
        const selected = await Promise.all(picked.map((asset) => normalizeForUpload(asset)));
        let durable = selected;
        if (Platform.OS !== 'web') {
          if (!draftDirectory) throw new Error('草稿目录不可用');
          draftDirectory.create({ idempotent: true, intermediates: true });
          durable = [];
          for (const image of selected) {
            const destination = new File(
              draftDirectory,
              `${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`,
            );
            await new File(image.uri).copy(destination);
            durable.push({ ...image, uri: destination.uri });
          }
        }
        setImages((current) => [...current, ...durable].slice(0, 10));
        setMutationId('');
        setError(null);
      }
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : t('选择照片失败'));
    }
  };

  const submit = () => {
    if (sending) return;
    if (!images.length && !caption.trim()) {
      setError(t('请先写点内容或选择照片'));
      return;
    }
    if (!user) return;
    setSending(true);
    setError(null);
    const id = mutationId || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setMutationId(id);
    const pet = pets.find((item) => item.id === petId) ?? null;
    // 乐观发布：先在社区列表里落一条本地帖子（本地图片预览 + 发布状态），
    // 上传与落库在后台跑，主人不用盯着转圈等图片传完。
    const entry = stagePost(
      {
        images,
        caption: caption.trim(),
        location: location.trim(),
        petId: petId ?? undefined,
        audience,
      },
      id,
      { id: user.id, displayName: user.displayName, avatarEmoji: user.avatarEmoji },
      pet ? { id: pet.id, name: pet.name, emoji: pet.avatar_emoji } : null,
      () => {
        // 发布成功：清掉本地草稿（失败时保留，待重试）
        void AsyncStorage.removeItem(draftKey).catch(() => {});
        try {
          if (draftDirectory?.exists) draftDirectory.delete();
        } catch {
          // 发布已确认成功，草稿文件清理失败不改变发布结果。
        }
      },
    );
    router.back();
    publishPost(entry);
  };

  return (
    <ScrollView contentContainerStyle={styles.form}>
      <View style={[styles.imagePicker, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.imagePickerEmpty}>
          <SymbolView
            name={{
              ios: 'photo.on.rectangle.angled',
              android: 'photo_library',
              web: 'photo_library',
            }}
            size={30}
            tintColor={theme.textSecondary}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {images.length
              ? t('已选择 {count}/10 张照片', { count: images.length })
              : t('可选择照片，也可只发文字')}
          </ThemedText>
        </View>
      </View>
      <View style={styles.mediaButtons}>
        <Pressable
          onPress={() => void pickImages(false)}
          style={[styles.mediaButton, { backgroundColor: theme.backgroundSelected }]}
        >
          <ThemedText type="smallBold">{t('从相册选择')}</ThemedText>
        </Pressable>
        <Pressable
          onPress={() => void pickImages(true)}
          style={[styles.mediaButton, { backgroundColor: theme.backgroundSelected }]}
        >
          <ThemedText type="smallBold">{t('拍照')}</ThemedText>
        </Pressable>
      </View>
      {!!images.length && (
        <ScrollView horizontal contentContainerStyle={styles.mediaRow}>
          {images.map((image, index) => (
            <View key={`${image.uri}-${index}`}>
              <Image source={{ uri: image.uri }} style={styles.imagePreview} contentFit="cover" />
              <Pressable
                onPress={() => {
                  setImages((current) => current.filter((_, i) => i !== index));
                  setMutationId('');
                  if (Platform.OS !== 'web' && new File(image.uri).exists)
                    new File(image.uri).delete();
                }}
              >
                <ThemedText type="small" style={{ color: theme.danger }}>
                  {t('移除')}
                </ThemedText>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}

      {pets.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.petRow}
        >
          {pets.map((pet) => {
            const selected = pet.id === petId;
            return (
              <Pressable
                key={pet.id}
                onPress={() => {
                  setPetId(pet.id === petId ? null : pet.id);
                  setMutationId('');
                }}
                style={[styles.petChip, selected && { backgroundColor: theme.tint }]}
              >
                <ThemedText type="small" themeColor={selected ? 'onTint' : undefined}>
                  {pet.avatar_emoji} {pet.name}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {!diaryJobId && agentDraft ? (
        <View
          style={[
            styles.agentDraftCard,
            { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
          ]}
        >
          <View style={styles.agentDraftHead}>
            <SymbolView
              name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
              tintColor={theme.tint}
              size={14}
            />
            <ThemedText type="smallBold" style={styles.agentDraftTitle}>
              {t('来自助手的草稿（仅自己可见）')}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('移除助手草稿')}
              onPress={() => void removeAgentDraft()}
              hitSlop={6}
            >
              <ThemedText type="small" themeColor="textSecondary">
                {t('移除')}
              </ThemedText>
            </Pressable>
          </View>
          <ThemedText type="small">{agentDraft.caption}</ThemedText>
          {agentDraft.location ? (
            <ThemedText type="small" themeColor="textSecondary">
              {t('地点：{location}', { location: agentDraft.location })}
            </ThemedText>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('把助手草稿填入正文')}
            onPress={() => {
              setCaption(agentDraft.caption);
              if (agentDraft.location) setLocation(agentDraft.location);
              setMutationId('');
            }}
            style={[styles.agentDraftApply, { backgroundColor: theme.tint }]}
          >
            <ThemedText type="smallBold" themeColor="onTint">
              {t('填入到正文')}
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      <TextInput
        value={caption}
        onChangeText={(value) => {
          setCaption(value);
          setMutationId('');
        }}
        placeholder={t('记录和它的这一刻…')}
        placeholderTextColor={theme.textSecondary}
        multiline
        maxLength={500}
        style={[styles.captionInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
      />
      <ThemedText type="small" themeColor="textSecondary" style={styles.counter}>
        {caption.length}/500
      </ThemedText>

      <TextInput
        value={location}
        onChangeText={(value) => {
          setLocation(value);
          setMutationId('');
        }}
        placeholder={t('地点名称（选填，不会使用你的实时位置）')}
        placeholderTextColor={theme.textSecondary}
        maxLength={80}
        style={[styles.locationInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
      />

      <View style={styles.mediaButtons}>
        {(['public', 'followers'] as const).map((item) => (
          <Pressable
            key={item}
            onPress={() => {
              setAudience(item);
              setMutationId('');
            }}
            style={[
              styles.mediaButton,
              { backgroundColor: audience === item ? theme.tint : theme.backgroundSelected },
            ]}
          >
            <ThemedText type="smallBold" themeColor={audience === item ? 'onTint' : undefined}>
              {item === 'public' ? t('公开') : t('仅粉丝可见')}
            </ThemedText>
          </Pressable>
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {Platform.OS === 'web'
          ? t('草稿会保存文字和可见范围；网页刷新后照片需重新选择。')
          : t('草稿会保存文字、照片和可见范围，可稍后继续编辑。')}
      </ThemedText>

      {error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      ) : null}

      <Pressable
        onPress={submit}
        disabled={sending}
        style={({ pressed }) => [
          styles.primaryButton,
          { backgroundColor: theme.tint },
          pressed && { opacity: 0.85 },
        ]}
      >
        {sending ? (
          <ActivityIndicator color={theme.onTint} />
        ) : (
          <ThemedText type="smallBold" themeColor="onTint">
            {t('分享')}
          </ThemedText>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
  },
  // W10 助手草稿槽：独立卡片，不改变既有输入区布局
  agentDraftCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  agentDraftHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  agentDraftTitle: { flex: 1 },
  agentDraftApply: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  // 表单：统一定宽（100%）+ 内容居中限宽 + 水平边距，杜绝宽度收缩差异
  form: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },

  loginGuide: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
  },

  imagePicker: {
    width: '100%',
    height: 170,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePickerEmpty: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  imagePreview: {
    width: 96,
    height: 96,
    borderRadius: 12,
  },
  mediaButtons: { flexDirection: 'row', gap: Spacing.two },
  mediaButton: { borderRadius: 14, padding: Spacing.two },
  mediaRow: { gap: Spacing.two },

  petRow: {
    gap: Spacing.two,
  },
  petChip: {
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 7,
    backgroundColor: 'rgba(148,131,111,0.12)',
  },

  captionInput: {
    width: '100%',
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 14,
    padding: Spacing.three,
    textAlignVertical: 'top',
    fontSize: 15,
  },
  locationInput: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    padding: Spacing.three,
    fontSize: 15,
  },
  counter: {
    alignSelf: 'flex-end',
    marginTop: -Spacing.two,
    fontSize: 11,
  },

  primaryButton: {
    width: '100%',
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: Spacing.one,
  },
  sendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
