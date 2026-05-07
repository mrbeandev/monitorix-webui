import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatValue } from '../lib/time';
import type { CatalogModule } from '../lib/types';

interface Props {
  module: CatalogModule;
  refreshSec: number;
}

export default function SummaryCards({ module, refreshSec }: Props) {
  const [latestByDs, setLatestByDs] = useState<Record<string, number | null>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!module.summary?.length) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const dsList = module.summary.map((s) => s.ds);

    const fetchLatest = async () => {
      try {
        const ctrl = new AbortController();
        const res = await api.latest(module.name, dsList, ctrl.signal);
        if (!cancelled) {
          setLatestByDs(res.latest);
          setLoading(false);
        }
      } catch (e) {
        if (!cancelled && (e as Error).name !== 'AbortError') {
          setLoading(false);
        }
      }
    };

    fetchLatest();
    const id = refreshSec > 0 ? window.setInterval(fetchLatest, refreshSec * 1000) : null;
    return () => {
      cancelled = true;
      if (id) clearInterval(id);
    };
  }, [module, refreshSec]);

  if (!module.summary?.length) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {module.summary.map((s) => {
        const v = latestByDs[s.ds];
        return (
          <div key={s.ds} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3">
            <div className="text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</div>
            <div className="mt-1 font-mono text-lg text-zinc-100">
              {loading && v === undefined ? (
                <Loader2 className="h-4 w-4 animate-spin text-zinc-600" />
              ) : (
                formatValue(v ?? null, s.format, s.unit)
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
