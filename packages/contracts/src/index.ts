export type Locale = 'uk' | 'en' | 'ru';

export interface BriefSubmission {
  readonly name: string;
  readonly contact: string;
  readonly service: string;
  readonly budget?: string;
  readonly message: string;
  readonly locale: Locale;
}

export interface WebVitalMetric {
  readonly name: 'LCP' | 'CLS' | 'INP' | 'FCP' | 'TTFB';
  readonly value: number;
  readonly rating: 'good' | 'needs-improvement' | 'poor';
  readonly id: string;
}

export interface TelemetryEvent {
  readonly name: string;
  readonly properties?: Record<string, string | number | boolean>;
  readonly timestamp: number;
}
