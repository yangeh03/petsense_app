import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useAuth } from '@/hooks/use-auth';
import { useDemoSession } from '@/hooks/use-demo-mode';
import { useTranslation } from '@/i18n';
import { fetchDashboard } from '@/services/api';
import { demoDashboard, demoObservations } from '@/services/demo-telemetry';
import { refreshCareRules } from '@/services/care-rules';
import { observationsForPet } from '@/services/observation-view';
import { fetchObservations } from '@/services/observations';
import type { ObservationPeriod, Observations } from '@/types/observations';
import type { DashboardData } from '@/types/social';

type Result = {
  userId: number;
  dashboard: DashboardData | null;
  observations: Observations | null;
};

/** Scope cached data to the signed-in user; refresh profile, history and current snapshot together. */
export function useObservations(period: ObservationPeriod, enabled = true, includeDemo = false) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const demo = useDemoSession(includeDemo);
  const fetchEnabled = enabled && !demo;
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const load = useCallback(async () => {
    if (!user || !fetchEnabled) return;
    const requestId = ++sequence.current;
    setBusy(true);
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 12_000);
    const [dashboard, observations] = await Promise.allSettled([
      fetchDashboard(undefined, abort.signal),
      fetchObservations(period, abort.signal),
    ]);
    clearTimeout(timeout);
    if (requestId !== sequence.current) return;
    if (dashboard.status === 'fulfilled') {
      // W09：受管理告警规则随宠物探测（TTL 去抖；失败恢复本地告警）
      void refreshCareRules(dashboard.value.pet?.id ?? null);
    }
    setResult((old) => ({
      userId: user.id,
      dashboard:
        dashboard.status === 'fulfilled'
          ? dashboard.value
          : old?.userId === user.id
            ? old.dashboard
            : null,
      observations:
        observations.status === 'fulfilled'
          ? observations.value
          : old?.userId === user.id
            ? old.observations
            : null,
    }));
    setError(
      dashboard.status === 'rejected' || observations.status === 'rejected'
        ? t('部分数据未能更新，已保留最近记录。请重试。')
        : '',
    );
    setBusy(false);
  }, [user, period, fetchEnabled, t]);
  useFocusEffect(
    useCallback(() => {
      if (!fetchEnabled) return;
      void load();
      const timer = setInterval(() => void load(), 15_000);
      return () => {
        clearInterval(timer);
        controller.current?.abort();
        sequence.current += 1;
      };
    }, [load, fetchEnabled]),
  );
  if (demo) {
    return {
      dashboard: demoDashboard,
      observations: demoObservations(period, demo.startedAt, demo.now),
      error: '',
      busy: false,
      reload: load,
    };
  }
  const scoped = result?.userId === user?.id ? result : null;
  return {
    dashboard: scoped?.dashboard ?? null,
    observations: observationsForPet(scoped?.dashboard ?? null, scoped?.observations ?? null),
    error: scoped ? error : '',
    busy,
    reload: load,
  };
}
