'use client';

import { useEffect, useState } from 'react';

export type NoahUsageMeter = { used: number; limit: number; resetsAt: number };

export function useNoahUsageMeter(enabled: boolean) {
  const [meter, setMeter] = useState<NoahUsageMeter | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active: AbortController | undefined;
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      active?.abort();
      if (document.visibilityState !== 'visible') return;
      timer = window.setTimeout(refresh, 30000);
      const request = new AbortController();
      active = request;
      fetch('/api/noah/usage?view=profile-meter', { signal: request.signal, cache: 'no-store' })
        .then(async response => {
          if (!response.ok) return null;
          const { meter } = await response.json() as { meter: Omit<NoahUsageMeter, 'resetsAt'> | null };
          if (!meter) return null;
          const serverTime = Date.parse(response.headers.get('Date') ?? '');
          const dayMs = 86_400_000;
          const now = Number.isFinite(serverTime) ? serverTime : Date.now();
          return { ...meter, resetsAt: (Math.floor(now / dayMs) + 1) * dayMs };
        })
        .then(value => { if (!request.signal.aborted) setMeter(value); })
        .catch(() => { if (!request.signal.aborted) setMeter(null); });
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active?.abort();
      document.removeEventListener('visibilitychange', refresh);
      window.clearTimeout(timer);
    };
  }, [enabled]);

  return enabled ? meter : null;
}

export function noahUsedFraction(meter: NoahUsageMeter) {
  return Math.min(1, meter.used / meter.limit);
}

export function noahRemainingPercent(meter: NoahUsageMeter, locale: string) {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(1 - noahUsedFraction(meter));
}
