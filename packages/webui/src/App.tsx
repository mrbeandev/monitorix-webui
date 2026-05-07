import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Header from '@/components/Header';
import SidebarContent from '@/components/SidebarContent';
import ChartCard from '@/components/ChartCard';
import SummaryCards from '@/components/SummaryCards';
import TimeRangePicker from '@/components/TimeRangePicker';
import { ThemeProvider } from '@/components/theme-provider';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { useCatalog } from '@/hooks/useCatalog';
import { DEFAULT_RANGE } from '@/lib/time';
import type { TimeRange } from '@/lib/types';

function AppShell() {
  const { catalog, system, error, loading } = useCatalog();
  const [selected, setSelected] = useState<string | null>(null);
  const [range, setRange] = useState<TimeRange>(DEFAULT_RANGE);
  const [refreshSec, setRefreshSec] = useState<number>(60);
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  const handleSelect = (name: string) => {
    setSelected(name);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-full flex-col bg-[var(--color-background)] text-[var(--color-foreground)]">
      <Header system={system} onOpenSidebar={() => setSidebarOpen(true)} />

      <div className="flex flex-1 overflow-hidden">
        {/* desktop sidebar */}
        <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:overflow-y-auto md:border-r md:border-[var(--color-border)] md:bg-[var(--color-card)]/40">
          <SidebarContent catalog={catalog} selected={selected} onSelect={setSelected} />
        </aside>

        {/* mobile drawer */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent side="left" className="flex flex-col p-0">
            <SheetHeader>
              <SheetTitle>Modules</SheetTitle>
              <SheetDescription>Tap a module to view its charts</SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto">
              <SidebarContent catalog={catalog} selected={selected} onSelect={handleSelect} />
            </div>
          </SheetContent>
        </Sheet>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-5">
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/5 p-4 text-sm text-[var(--color-destructive)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-medium">Failed to load catalog</div>
                  <div className="mt-1 font-mono text-xs opacity-80">{error}</div>
                </div>
              </div>
            )}

            {loading && !catalog && (
              <div className="text-sm text-[var(--color-muted-foreground)]">Loading…</div>
            )}

            {activeModule && (
              <>
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-semibold tracking-tight">
                      {activeModule.title}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
                      <span className="font-mono">{activeModule.name}.rrd</span>
                      {activeModule.tier === 1 && (
                        <span className="rounded bg-[color-mix(in_oklch,var(--color-success)_15%,transparent)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-success)] ring-1 ring-[color-mix(in_oklch,var(--color-success)_30%,transparent)]">
                          curated
                        </span>
                      )}
                      {activeModule.tier === 2 && (
                        <span className="rounded bg-[var(--color-secondary)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-muted-foreground)]">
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
                  <div className="mb-4 sm:mb-5">
                    <SummaryCards module={activeModule} refreshSec={refreshSec} />
                  </div>
                )}

                {activeModule.hasRrd ? (
                  activeModule.charts.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-2">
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
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 text-sm text-[var(--color-muted-foreground)]">
                      RRD found, but no curated chart spec or auto-discovered DSes match.
                    </div>
                  )
                ) : (
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 text-sm text-[var(--color-muted-foreground)]">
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

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}
