import type {
  MetricKey,
  MetricSummary,
  ObservationPeriod,
  Observations,
} from '@/types/observations';
import type { DashboardData } from '@/types/social';
import type { TelemetryFrame, TelemetrySeries } from '@/types/telemetry';
import type { UwbPosition } from '@/types/uwb';

export const DEMO_DEVICE_ID = 'demo-collar';
export const DEMO_MAP_ID = 'demo-home';
const SECOND = 1_000;
const DAY = 86_400_000;
const SHANGHAI_OFFSET = 8 * 3_600_000;
const JUMP_SECONDS = 2;
const BARK_SECONDS = 5;
const SCRIPT = [
  ['walking', 5],
  ['standing', 5],
  ['sitting', 5],
  ['lying down', 5],
  ['standing', 5],
  ['walking', 5],
  ['jumping', JUMP_SECONDS],
  ['walking', 5],
  ['jumping', JUMP_SECONDS],
  ['standing', 5],
  ['standing', BARK_SECONDS],
] as const;

export const DEMO_CYCLE_SECONDS = SCRIPT.reduce((total, [, length]) => total + length, 0);
const BARK_START = DEMO_CYCLE_SECONDS - BARK_SECONDS;

function demoAction(second: number) {
  let offset = ((second % DEMO_CYCLE_SECONDS) + DEMO_CYCLE_SECONDS) % DEMO_CYCLE_SECONDS;
  for (const [label, length] of SCRIPT) {
    if (offset < length) return label;
    offset -= length;
  }
  return SCRIPT[0][0];
}

function walkingTime(second: number) {
  const withinCycle = second % DEMO_CYCLE_SECONDS;
  let end = 0;
  return SCRIPT.reduce((total, [action, length]) => {
    const start = end;
    end += length;
    return action === 'walking'
      ? total +
          Math.floor(second / DEMO_CYCLE_SECONDS) * length +
          Math.min(length, Math.max(0, withinCycle - start))
      : total;
  }, 0);
}

export function demoPosition(frame: TelemetryFrame): UwbPosition {
  const walking = walkingTime(Math.floor(frame.tsMs / SECOND));
  const phase = walking / 11;
  return {
    schemaVersion: 1,
    deviceId: DEMO_DEVICE_ID,
    mapId: DEMO_MAP_ID,
    mapVersion: '1',
    tagId: 1,
    status: 'ok',
    fresh: true,
    position: { x: 6.7 + Math.sin(phase) * 2.4, y: 5.9 + Math.cos(phase) * 1.8 },
    quality: { score: 0.96, residualM: 0.09, insideMap: true },
    remainingMs: 10_000,
    expiresAt: new Date(Date.parse(frame.receivedAt) + 10_000).toISOString(),
    sequence: Math.floor(frame.tsMs / SECOND),
  };
}

export const demoDashboard: DashboardData = {
  pet: {
    id: -1,
    user_id: -1,
    name: 'Marni',
    species: 'dog',
    breed: '',
    avatar_emoji: '🐕',
    device_id: DEMO_DEVICE_ID,
    created_at: '2026-01-01T00:00:00Z',
  },
  latest: null,
  today: { sleepMinutes: 0, activeMinutes: 0, avgHeartRate: 0 },
  insight: { icon: '🐾', text: '演示数据' },
};

export function demoFrame(startedAt: number, now: number): TelemetryFrame {
  const second = Math.floor((now - startedAt) / SECOND);
  const label = demoAction(second);
  const moving = label === 'walking' || label === 'jumping';
  const barking = second % DEMO_CYCLE_SECONDS >= BARK_START;
  const variation = Math.sin(second / 5);
  const receivedAt = new Date(now).toISOString();
  const motionPhase = walkingTime(Math.max(0, second)) / 11;
  const distanceMm = [4160, 5510, 6280].map((base, index) =>
    Math.round(base + Math.sin(motionPhase + index) * 1300),
  );
  return {
    deviceId: DEMO_DEVICE_ID,
    tsMs: now - startedAt,
    receivedAt,
    health: {
      valid: true,
      heartRate: Math.round(86 + variation * 4 + (moving ? 13 : 0)),
      spo2: Number((98 + variation * 0.6).toFixed(1)),
      bodyTemp: Number((38.3 + variation * 0.25).toFixed(1)),
      envTemp: Number((24.8 + variation * 0.4).toFixed(1)),
      respiration: moving ? 26 : 19,
      microCir: 4.2,
      fatigue: 0,
      hrvSdnn: Math.round(48 + variation * 3),
      hrvRmssd: Math.round(37 + variation * 3),
      rrInterval: 680 - (moving ? 80 : 0),
      systolic: 126,
      diastolic: 78,
    },
    battery: { ok: true, found: true, percent: Math.max(12, 84 - second / 900), voltage: 4.08 },
    edge: {
      modelVersion: 'demo',
      action: { label, confidence: 0.94 + variation * 0.03 },
      sound: { label: barking ? 'bark' : 'quiet', confidence: barking ? 0.93 : 0 },
      acRms: barking ? 0.16 : 0.012 + variation * 0.004,
      inferenceUs: 3700 + Math.round(variation * 180),
      sdReady: true,
      sdTotalBytes: 32_000_000_000,
      sdUsedBytes: 3_204_000_000,
      sdFreeBytes: 28_796_000_000,
      captureActive: false,
    },
    uwb: {
      valid: true,
      tagId: 1,
      anchorId: 1,
      sequence: second,
      anchorMask: 7,
      kalmanEnabled: true,
      distanceMm,
      kalmanMm: distanceMm,
      rawMm: distanceMm.map((value) => value + Math.round(variation * 12)),
    },
    gps: {
      valid: true,
      status: 'ok',
      latitude: 22.6472 + Math.sin(motionPhase) * 0.00014,
      longitude: 113.9215 + Math.cos(motionPhase) * 0.00009,
      utc: receivedAt,
      remainingMs: 10_000,
    },
  };
}

export function demoSeries(startedAt: number, now: number): TelemetrySeries {
  const series: TelemetrySeries = { heartRate: [], spo2: [], bodyTemp: [] };
  for (let offset = 59; offset >= 0; offset--) {
    const t = now - offset * SECOND;
    const health = demoFrame(startedAt, t).health!;
    series.heartRate.push({ t, v: health.heartRate });
    series.spo2.push({ t, v: health.spo2 });
    series.bodyTemp.push({ t, v: health.bodyTemp });
  }
  return series;
}

function metric(avg: number, spread: number, count: number): MetricSummary {
  return { avg, min: avg - spread, max: avg + spread, count };
}

function demoMetrics(offset: number, count: number): Record<MetricKey, MetricSummary> {
  const variation = Math.sin(offset / 2);
  return {
    heartRate: metric(Math.round(92 + variation * 6), 8, count),
    spo2: metric(98 + variation * 0.5, 0.7, count),
    bodyTemp: metric(38.3 + variation * 0.3, 0.3, count),
    envTemp: metric(24.8 + variation, 0.8, count),
  };
}

export function demoObservations(
  period: ObservationPeriod,
  startedAt: number,
  now: number,
): Observations {
  const today = Math.floor((now + SHANGHAI_OFFSET) / DAY) * DAY - SHANGHAI_OFFSET;
  const days = period === 'month' ? 30 : period === 'week' ? 7 : 1;
  const start = today - (days - 1) * DAY;
  const iso = (t: number) => new Date(t).toISOString();
  const minutesToday = Math.floor((now - today) / 60_000);
  const firstToday = Math.max(today, startedAt - 8 * 60_000);
  const activeMinutes = minutesToday - Math.floor((firstToday - today) / 60_000);
  const seededSeconds = Math.max(0, Math.floor((startedAt - firstToday) / SECOND));
  const secondsSinceStart = Math.floor((now - startedAt) / SECOND);
  const secondsAtMidnight = Math.max(0, Math.floor((today - startedAt) / SECOND));
  const liveWalking = walkingTime(secondsSinceStart) - walkingTime(secondsAtMidnight);
  const movingMinutes = Math.min(
    activeMinutes,
    Math.round((seededSeconds * 0.45 + liveWalking) / 60),
  );
  const runs: NonNullable<Observations['timeline']>['runs'] = [
    { state: 'none', minutes: minutesToday - activeMinutes },
    { state: 'idle', minutes: activeMinutes - movingMinutes },
    { state: 'walk', minutes: movingMinutes },
    { state: 'none', minutes: 1440 - minutesToday },
  ];
  const observedSeconds = (days - 1) * 1800 + Math.floor((now - firstToday) / SECOND);
  const walkingSeconds = (days - 1) * 780 + Math.floor(seededSeconds * 0.45) + liveWalking;
  const lastCycle = Math.floor((secondsSinceStart - BARK_START) / DEMO_CYCLE_SECONDS);
  const soundAt =
    lastCycle < 0
      ? startedAt - 15_000
      : startedAt + (lastCycle * DEMO_CYCLE_SECONDS + BARK_START) * SECOND;
  const soundFrames =
    lastCycle < 0 ? 2 : Math.min(BARK_SECONDS, Math.floor((now - soundAt) / SECOND) + 1);
  const soundVisible = soundAt >= start;
  const count = period === 'day' ? 12 : days;
  const interval = period === 'day' ? 3_600_000 : DAY;
  const buckets = Array.from({ length: count }, (_, index) => {
    const time =
      period === 'day'
        ? Math.max(start, Math.floor(now / interval) * interval - 11 * interval)
        : start;
    const t = time + index * interval;
    return {
      startAt: iso(t),
      label: new Date(t).toLocaleString('zh-CN', {
        timeZone: 'Asia/Shanghai',
        ...(period === 'day'
          ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
          : { month: 'numeric', day: 'numeric' }),
      }),
      observedSeconds: 180,
      metrics: demoMetrics(index, 180),
    };
  }).filter((bucket) => Date.parse(bucket.startAt) <= now);
  return {
    deviceId: DEMO_DEVICE_ID,
    period,
    latest: null,
    summary: {
      observedSeconds,
      walkingSeconds,
      stationarySeconds: observedSeconds - walkingSeconds,
      soundEpisodeCount: Number(soundVisible),
      firstObservedAt: iso(days === 1 ? firstToday : start),
    },
    events: soundVisible
      ? [
          {
            id: -1,
            label: 'bark',
            startedAt: iso(soundAt),
            lastSeenAt: iso(soundAt + (soundFrames - 1) * SECOND),
            frames: soundFrames,
            confidence: 0.93,
            observedSeconds: soundFrames,
            experimental: false,
          },
        ]
      : [],
    metrics: demoMetrics(0, observedSeconds),
    buckets,
    range: { startAt: iso(start), endAt: iso(now) },
    retentionDays: 30,
    timeline:
      period === 'day'
        ? { startAt: iso(today), slotSeconds: 60, runs: runs.filter((run) => run.minutes > 0) }
        : undefined,
  };
}
