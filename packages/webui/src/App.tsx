import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ChartCard from './components/ChartCard';
import SummaryCards from './components/SummaryCards';
import TimeRangePicker from './components/TimeRangePicker';
import { useCatalog } from './hooks/useCatalog';
import { DEFAULT_RANGE } from './lib/time';
import type { TimeRange } from './lib/types';

export default function App() {
  const { catalog, system, error, loading } = useCatalog();
  const [selected, setSelected] = useState<string | null>(null);
  const [range, setRange] = useState<TimeRange>(DEFAULT_RANGE);
  const [refreshSec, setRefreshSec] = useState<number>(60);

  // pick first available module after catalog loads
  useEffect(() => {
    if (!catalog || selected) return;
    for (const cat of catalog.categories) {
      for (const m of cat.modules) {
        if (m.hasRrd && m.charts.length > 0) {
          setSelected(m.name);
          return;
        }
      }
    }
  }, [catalog, selected]);

  useEffect(() => {
    if (system?.refreshSec) setRefreshSec(system.refreshSec);
  }, [system?.refreshSec]);

  const activeModule = useMemo(() => {
    if (!catalog || !selected) return null;
    for (const cat of catalog.categories) {
      const m = cat.modules.find((x) => x.name === selected);
      if (m) return m;
    }
    return null;
  }, [catalog, selected]);

  return (
    <div className="flex h-full flex-col">
      <Header system={system} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar catalog={catalog} selected={selected} onSelect={setSelected} />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-medium">Failed to load catalog</div>
                  <div className="mt-1 font-mono text-xs text-red-400/80">{error}</div>
                </div>
              </div>
            )}

            {loading && !catalog && (
              <div className="text-sm text-zinc-500">Loading…</div>
            )}

            {activeModule && (
              <>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight text-zinc-100">
                      {activeModule.title}
                    </h2>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      <span className="font-mono">{activeModule.name}.rrd</span>
                      {activeModule.tier === 1 && (
                        <span className="ml-2 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400 ring-1 ring-emerald-500/30">
                          curated
                        </span>
                      )}
                      {activeModule.tier === 2 && (
                        <span className="ml-2 rounded bg-zinc-700/40 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 ring-1 ring-zinc-700/50">
                          auto-discovered
                        </span>
                      )}
                    </div>
                  </div>
                  <TimeRangePicker
                    value={range}
                    onChange={setRange}
                    refreshSec={refreshSec}
                    onRefreshChange={setRefreshSec}
                  />
                </div>

                {activeModule.summary && activeModule.summary.length > 0 && (
                  <div className="mb-5">
                    <SummaryCards module={activeModule} refreshSec={refreshSec} />
                  </div>
                )}

                {activeModule.hasRrd ? (
                  activeModule.charts.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                      {activeModule.charts.map((c) => (
                        <ChartCard
                          key={c.id}
                          module={activeModule.name}
                          chart={c}
                          range={range}
                          refreshSec={refreshSec}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-500">
                      RRD found, but no curated chart spec or auto-discovered DSes match.
                    </div>
                  )
                ) : (
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-500">
                    Module is enabled but {activeModule.name}.rrd is not in {catalog?.baseLib}.
                    <br />
                    Wait a couple of refresh cycles for Monitorix to create it.
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
