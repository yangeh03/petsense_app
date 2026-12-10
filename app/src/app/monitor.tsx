import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { useObservations } from '@/hooks/use-observations';
import { useTelemetry } from '@/hooks/use-telemetry';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { clockTime, currentPrediction } from '@/services/observation-view';
import { parseTelemetryMessage } from '@/services/telemetry-service';
import { storageSpace } from '@/services/storage-space';

/** Engineering detail is a deliberate second layer, including only fields actually reported. */
export default function MonitorScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const { latest, isFresh, now, displayState, demo } = useTelemetry();
  const { dashboard, observations, error, reload } = useObservations('day', true, true);
  const [more, setMore] = useState(false);
  const snapshot = observations?.latest
    ? parseTelemetryMessage(
        JSON.stringify({
          topic: 'petsense/sensor/edge_v1',
          received_at: observations.latest.receivedAt,
          payload: observations.latest.payload,
        }),
      )
    : null;
  const device = dashboard?.pet?.device_id;
  const frame =
    latest?.deviceId === device && isFresh
      ? latest
      : snapshot?.deviceId === device
        ? snapshot
        : null;
  const age = frame ? now - Date.parse(frame.receivedAt) : Infinity;
  const gps = frame?.gps;
  const gpsFresh =
    gps?.valid && age >= -5000 && age < gps.remainingMs && displayState !== 'replaying';
  const fresh = !!frame && age >= -5000 && age < 10_000 && displayState !== 'replaying';
  const edge = frame?.edge;
  const prediction = currentPrediction(frame, !!frame);
  const health = frame?.health?.valid ? frame.health : null;
  const unavailable = t('未上报');
  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.scroll}>
      <View style={[styles.container, { paddingTop: insets.top + 20 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('返回')}
          onPress={() => router.back()}
          style={styles.tap}
        >
          <ThemedText style={{ color: theme.tintForeground }}>‹ {t('返回')}</ThemedText>
        </Pressable>
        <ThemedText style={styles.title}>{t('项圈诊断')}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {demo
            ? t('演示模式 · 模拟项圈与传感器读数')
            : t('用于排查设备与识别结果；此页保留模型和传感器参数。')}
        </ThemedText>
        {error ? (
          <Pressable accessibilityRole="button" onPress={() => void reload()}>
            <ThemedText style={{ color: theme.warningForeground }}>
              {error} {t('点击重试')}
            </ThemedText>
          </Pressable>
        ) : null}
        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText
            type="smallBold"
            style={{ color: fresh ? theme.onlineForeground : theme.textSecondary }}
          >
            {demo ? t('演示项圈在线') : fresh ? t('设备正在上报') : t('当前没有新鲜数据')}
          </ThemedText>
          <Row label={t('设备')} value={device || t('未绑定')} />
          <Row
            label={t('最近接收')}
            value={
              frame
                ? clockTime(frame.receivedAt) + (fresh ? '' : ' · ' + t('历史记录'))
                : unavailable
            }
          />
          <Row
            label={t('电量')}
            value={
              frame?.battery?.found
                ? `${Math.round(frame.battery.percent)}% · ${frame.battery.voltage.toFixed(3)}V`
                : unavailable
            }
          />
        </View>
        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText style={styles.section}>
            {t('端侧识别')}
            {fresh ? '' : ' · ' + t('最近记录')}
          </ThemedText>
          <Row label={t('动作')} value={frame ? prediction.action : unavailable} />
          <Row
            label={t('动作置信度')}
            value={edge?.action ? `${Math.round(edge.action.confidence * 100)}%` : unavailable}
          />
          <Row
            label={t('声音')}
            value={
              frame
                ? prediction.sound + (prediction.experimental ? t('（实验性）') : '')
                : unavailable
            }
          />
          <Row
            label={t('声音置信度')}
            value={
              edge?.sound?.label === 'quiet'
                ? t('安静由能量门限判断')
                : edge?.sound
                  ? `${Math.round(edge.sound.confidence * 100)}%`
                  : unavailable
            }
          />
          {!demo && (
            <ThemedText type="small" themeColor="textSecondary">
              {t('动作与声音由项圈模型推理，服务端只做存储与片段合并。没有上报时不推断状态。')}
            </ThemedText>
          )}
        </View>
        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText style={styles.section}>
            {t('体征传感器')}
            {fresh ? '' : ' · ' + t('最近记录')}
          </ThemedText>
          <Row
            label={t('有效性')}
            value={
              frame?.health
                ? frame.health.valid
                  ? t('硬件标记有效')
                  : t('硬件标记无效')
                : unavailable
            }
          />
          {health && (
            <>
              <Row
                label={t('心率 / 血氧')}
                value={`${health.heartRate || '—'} bpm / ${health.spo2 || '—'}%`}
              />
              <Row
                label={t('传感器 / 环境温度')}
                value={`${health.bodyTemp || '—'}℃ / ${health.envTemp || '—'}℃`}
              />
              <Row
                label={t('呼吸')}
                value={
                  health.respiration > 0
                    ? t('{value}次/分', { value: health.respiration })
                    : unavailable
                }
              />
              <Row
                label={t('HRV（SDNN）')}
                value={health.hrvSdnn > 0 ? `${health.hrvSdnn}ms` : unavailable}
              />
            </>
          )}
          <ThemedText type="small" themeColor="textSecondary">
            {t('硬件有效标记不代表已完成临床校准。零值及未支持指标不作为正常测量结果。')}
          </ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: more }}
          onPress={() => setMore(!more)}
          style={styles.tap}
        >
          <ThemedText type="smallBold" style={{ color: theme.tintForeground }}>
            {more ? t('收起技术参数 −') : t('展开技术参数 ＋')}
          </ThemedText>
        </Pressable>
        <Row
          label={t('SD 剩余 / 总容量')}
          value={
            fresh
              ? `${storageSpace(edge?.sdFreeBytes)} / ${storageSpace(edge?.sdTotalBytes)}`
              : t('等待设备在线')
          }
        />
        {more && (
          <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
            <Row label={t('模型')} value={edge?.modelVersion || unavailable} />
            <Row
              label={t('声音 AC RMS')}
              value={edge?.acRms !== undefined ? edge.acRms.toFixed(6) : unavailable}
            />
            <ThemedText type="small" themeColor="textSecondary">
              {t('RMS 为相对幅度，不是分贝。当前摘要上报不含可播放的原始录音。')}
            </ThemedText>
            <Row
              label={t('推理耗时')}
              value={edge?.inferenceUs !== undefined ? `${edge.inferenceUs}µs` : unavailable}
            />
            <Row
              label={t('SD 卡')}
              value={
                edge?.sdReady === undefined ? unavailable : edge.sdReady ? t('就绪') : t('未就绪')
              }
            />
            <Row
              label={t('实验采集')}
              value={
                edge?.captureActive === undefined
                  ? unavailable
                  : edge.captureActive
                    ? t('采集中')
                    : t('未开启')
              }
            />
            <Row
              label={t('UWB 测距')}
              value={
                frame?.uwb?.valid
                  ? frame.uwb.distanceMm.map((v) => `${v}mm`).join(' / ')
                  : unavailable
              }
            />
            <Row
              label={t('GPS 状态')}
              value={
                gpsFresh
                  ? t('已定位')
                  : gps?.valid
                    ? t('定位已过期')
                    : {
                        disabled: t('已关闭'),
                        starting: t('启动中'),
                        searching: t('搜星中'),
                        stale: t('定位已过期'),
                        error: t('定位异常'),
                      }[gps?.status || ''] || unavailable
              }
            />
            <Row
              label={t('GPS 经纬度（WGS84）')}
              value={
                gpsFresh ? `${gps.latitude?.toFixed(7)}, ${gps.longitude?.toFixed(7)}` : unavailable
              }
            />
            <Row label={t('GPS UTC')} value={gpsFresh ? gps.utc || unavailable : unavailable} />
            <Row
              label={t('设备运行')}
              value={frame ? t('{value}秒', { value: Math.floor(frame.tsMs / 1000) }) : unavailable}
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.value}>
        {value}
      </ThemedText>
    </View>
  );
}
const styles = StyleSheet.create({
  scroll: { alignItems: 'center' },
  container: { width: '100%', maxWidth: 640, paddingHorizontal: 24, paddingBottom: 80, gap: 18 },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  section: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  card: { borderRadius: 22, padding: 20, gap: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 20 },
  value: { flex: 1, textAlign: 'right' },
  tap: { paddingVertical: 10, alignSelf: 'flex-start' },
});
