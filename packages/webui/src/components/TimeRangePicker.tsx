import { clsx } from 'clsx';
import { RefreshCw } from 'lucide-react';
import { TIME_PRESETS } from '../lib/time';
import type { TimeRange } from '../lib/types';

interface Props {
  value: TimeRange;
  onChange: (r: TimeRange) => void;
  refreshSec: number;
  onRefreshChange: (s: number) => void;
  onRefreshNow?: () => void;
}

const REFRESH_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '60s', value: 60 },
  { label: '5m', value: 300 },
];

export default function TimeRangePicker({
  value, onChange, refreshSec, onRefreshChange, onRefreshNow,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900/60 p-0.5">
        {TIME_PRESETS.map((p) => {
          const active = value.key === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => onChange({ key: p.key, from: p.from, to: p.to })}
              className={clsx(
                'rounded-md px-3 py-1 text-xs font-medium transition',
                active
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200',
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2 py-1">
        <RefreshCw className="h-3 w-3 text-zinc-500" />
        <select
          value={refreshSec}
          onChange={(e) => onRefreshChange(Number(e.target.value))}
          className="bg-transparent text-xs text-zinc-300 focus:outline-none"
        >
          {REFRESH_OPTIONS.map((o) => (
            <option key={o.value} value={o.value} className="bg-zinc-900">
              {o.label}
            </option>
          ))}
        </select>
        {onRefreshNow && (
          <button
            type="button"
            onClick={onRefreshNow}
            className="ml-1 rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
            title="Refresh now"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}
