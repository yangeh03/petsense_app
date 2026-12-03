import { create } from 'zustand';

type DemoSession = { startedAt: number; now: number };
type DemoState = { session: DemoSession | null; setEnabled: (enabled: boolean) => void };
let timer: ReturnType<typeof setInterval> | undefined;

const useDemoStore = create<DemoState>((set) => ({
  session: null,
  setEnabled(enabled) {
    clearInterval(timer);
    timer = undefined;
    if (!enabled) {
      set({ session: null });
      return;
    }
    const startedAt = Date.now();
    set({ session: { startedAt, now: startedAt } });
    timer = setInterval(() => {
      const now = Date.now();
      set({ session: { startedAt, now } });
    }, 1000);
  },
}));

export function useDemoMode() {
  return {
    enabled: useDemoStore((state) => state.session !== null),
    setEnabled: useDemoStore((state) => state.setEnabled),
  };
}

export function useDemoSession(includeDemo = true) {
  return useDemoStore((state) => (includeDemo ? state.session : null));
}
