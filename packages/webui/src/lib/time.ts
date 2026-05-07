import type { TimeRange, TimeRangeKey } from './types';

export const TIME_PRESETS: { key: Exclude<TimeRangeKey, 'custom'>; label: string; from: string; to: string }[] = [
  { key: '1h',  label: '1h',  from: 'now-1h',  to: 'now' },
  { key: '6h',  label: '6h',  from: 'now-6h',  to: 'now' },
  { key: '24h', label: '24h', from: 'now-1d',  to: 'now' },
  { key: '7d',  label: '7d',  from: 'now-7d',  to: 'now' },
  { key: '30d', label: '30d', from: 'now-30d', to: 'now' },
];

export const DEFAULT_RANGE: TimeRange = { key: '6h', from: 'now-6h', to: 'now' };

export function rangeFromKey(key: TimeRangeKey): TimeRange {
  if (key === 'custom') return DEFAULT_RANGE;
  const p = TIME_PRESETS.find((t) => t.key === key);
  return p ? { key, from: p.from, to: p.to } : DEFAULT_RANGE;
}

export function formatBytes(n: number, unit: string | undefined): string {
  // Monitorix stores most memory DSes in kB (read straight from /proc/meminfo)
  if (unit === 'KB' || unit === 'kb' || unit === 'kB') {
    if (n < 1024) return `${n.toFixed(0)} KB`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} MB`;
    return `${(n / 1024 / 1024).toFixed(2)} GB`;
  }
  if (unit === 'MB' || unit === 'mb') {
    if (n < 1024) return `${n.toFixed(1)} MB`;
    return `${(n / 1024).toFixed(2)} GB`;
  }
  if (n < 1024) return `${n.toFixed(0)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '—';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatValue(value: number | null | undefined, format: string | undefined, unit?: string): string {
  if (value === null || value === undefined || !isFinite(value)) return '—';
  switch (format) {
    case 'int':     return Math.round(value).toString();
    case 'percent': return `${value.toFixed(1)}%`;
    case 'bytes':   return formatBytes(value, unit);
    case 'duration':return formatDuration(value);
    case 'number':
    default:        return value < 10 ? value.toFixed(2) : value.toFixed(1);
  }
}
