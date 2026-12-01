export type WebVitalName = 'LCP' | 'CLS' | 'INP';

export interface WebVitalReport {
  readonly name: WebVitalName;
  readonly value: number;
  readonly rating: 'good' | 'needs-improvement' | 'poor';
}

const THRESHOLDS: Record<WebVitalName, readonly [number, number]> = {
  LCP: [2500, 4000],
  CLS: [0.1, 0.25],
  INP: [200, 500],
};

function rateMetric(name: WebVitalName, value: number): WebVitalReport['rating'] {
  const [good, poor] = THRESHOLDS[name];
  if (value <= good) return 'good';
  if (value <= poor) return 'needs-improvement';
  return 'poor';
}

export function reportError(error: unknown, context?: Record<string, string>): void {
  const endpoint = import.meta.env.VITE_TELEMETRY_ENDPOINT as string | undefined;
  const payload = {
    type: 'error',
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    context,
    url: typeof window !== 'undefined' ? window.location.href : undefined,
    timestamp: Date.now(),
  };

  if (endpoint && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    navigator.sendBeacon(endpoint, JSON.stringify(payload));
    return;
  }

  if (import.meta.env.DEV) {
    console.error('[Observability]', payload);
  }
}

export function trackEvent(
  name: string,
  properties?: Record<string, string | number | boolean>,
): void {
  const endpoint = import.meta.env.VITE_TELEMETRY_ENDPOINT as string | undefined;
  const payload = {
    type: 'event',
    name,
    properties,
    timestamp: Date.now(),
  };

  if (endpoint && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    navigator.sendBeacon(endpoint, JSON.stringify(payload));
  }
}

export function initWebVitals(onReport?: (report: WebVitalReport) => void): () => void {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
    return () => {};
  }

  const observers: PerformanceObserver[] = [];

  const observe = (entryType: string, handler: (entries: PerformanceEntryList) => void) => {
    try {
      const po = new PerformanceObserver((list) => handler(list.getEntries()));
      po.observe({ type: entryType, buffered: true });
      observers.push(po);
    } catch {
      // Unsupported entryType in this browser
    }
  };

  observe('largest-contentful-paint', (entries) => {
    const last = entries[entries.length - 1];
    if (!last) return;
    const report: WebVitalReport = {
      name: 'LCP',
      value: last.startTime,
      rating: rateMetric('LCP', last.startTime),
    };
    onReport?.(report);
    trackEvent('web_vital', {
      metric: 'LCP',
      value: Math.round(report.value),
      rating: report.rating,
    });
  });

  let clsValue = 0;
  observe('layout-shift', (entries) => {
    for (const entry of entries) {
      const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
      if (!shift.hadRecentInput && typeof shift.value === 'number') {
        clsValue += shift.value;
      }
    }
    const report: WebVitalReport = {
      name: 'CLS',
      value: clsValue,
      rating: rateMetric('CLS', clsValue),
    };
    onReport?.(report);
  });

  return () => {
    for (const po of observers) {
      po.disconnect();
    }
  };
}
