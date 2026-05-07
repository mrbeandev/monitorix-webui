import { RefreshCw } from 'lucide-react';
import { TIME_PRESETS } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { TimeRange } from '@/lib/types';

interface Props {
  value: TimeRange;
  onChange: (r: TimeRange) => void;
  refreshSec: number;
  onRefreshChange: (s: number) => void;
}

const REFRESH_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '60s', value: 60 },
  { label: '5m', value: 300 },
];

export default function TimeRangePicker({
  value, onChange, refreshSec, onRefreshChange,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-0.5">
        {TIME_PRESETS.map((p) => {
          const active = value.key === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => onChange({ key: p.key, from: p.from, to: p.to })}
              className={cn(
                'rounded-md px-2.5 sm:px-3 py-1 text-xs font-medium transition',
                active
                  ? 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] shadow-sm'
                  : 'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]',
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1">
        <RefreshCw className="h-3 w-3 text-[var(--color-muted-foreground)]" />
        <select
          value={refreshSec}
          onChange={(e) => onRefreshChange(Number(e.target.value))}
          className="bg-transparent text-xs text-[var(--color-foreground)] focus:outline-none"
        >
          {REFRESH_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
