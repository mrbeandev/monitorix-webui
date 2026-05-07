import { useMemo, useState } from 'react';
import ReactApexChart from 'react-apexcharts';
import type { ApexOptions } from 'apexcharts';
import { AlertCircle, Loader2, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useTheme } from './theme-provider';
import { useSeries } from '@/hooks/useSeries';
import type { ChartSpec, TimeRange } from '@/lib/types';

interface Props {
  module: string;
  chart: ChartSpec;
  range: TimeRange;
  refreshSec: number;
}

const DEFAULT_PALETTE = [
  '#3b82f6', '#22c55e', '#f97316', '#a855f7', '#06b6d4',
  '#ef4444', '#eab308', '#ec4899', '#84cc16', '#475569',
];

function shortDsName(ds: string): string {
  return ds.replace(/^[a-z]+\d*_/, '');
}

function buildOptions(
  chart: ChartSpec,
  resolvedTheme: 'light' | 'dark',
  big: boolean,
): ApexOptions {
  const colors = chart.colors ?? DEFAULT_PALETTE.slice(0, chart.ds.length);
  const isDark = resolvedTheme === 'dark';
  const gridColor = isDark ? '#27272a' : '#e4e4e7';
  const labelColor = isDark ? '#a1a1aa' : '#52525b';
  return {
    chart: {
      type: chart.stack ? 'area' : 'line',
      stacked: chart.stack ?? false,
      toolbar: {
        show: true,
        tools: {
          download: true, selection: false, zoom: true, zoomin: true, zoomout: true, pan: true, reset: true,
        },
      },
      animations: { enabled: false },
      background: 'transparent',
      fontFamily: 'inherit',
      zoom: { enabled: true, type: 'x', autoScaleYaxis: true },
    },
    theme: { mode: resolvedTheme },
    colors,
    stroke: { curve: 'smooth', width: chart.stack ? 1 : 2 },
    fill: chart.stack
      ? { type: 'gradient', gradient: { opacityFrom: 0.55, opacityTo: 0.15, shadeIntensity: 1 } }
      : { type: 'solid', opacity: 1 },
    dataLabels: { enabled: false },
    grid: {
      borderColor: gridColor,
      strokeDashArray: 3,
      xaxis: { lines: { show: false } },
      padding: { left: 8, right: 8, top: 0, bottom: 0 },
    },
    xaxis: {
      type: 'datetime',
      labels: { style: { colors: labelColor, fontSize: '11px' }, datetimeUTC: false },
      axisBorder: { color: gridColor },
      axisTicks: { color: gridColor },
    },
    yaxis: {
      labels: {
        style: { colors: labelColor, fontSize: '11px' },
        formatter: (v: number) => formatY(v, chart.unit),
      },
      min: chart.yMin,
      max: chart.yMax,
    },
    legend: {
      position: big ? 'right' : 'bottom',
      horizontalAlign: 'left',
      labels: { colors: labelColor },
      fontSize: '12px',
      markers: { strokeWidth: 0 },
    },
    tooltip: {
      theme: resolvedTheme,
      x: { format: 'MMM dd HH:mm:ss' },
      y: { formatter: (v) => (v == null ? '—' : `${formatY(v, chart.unit)}${chart.unit ? ' ' + chart.unit : ''}`) },
    },
  };
}

export default function ChartCard({ module, chart, range, refreshSec }: Props) {
  const { data, error, loading, fetching } = useSeries(module, chart.id, range, refreshSec);
  const { resolved } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const smallOptions = useMemo<ApexOptions>(
    () => buildOptions(chart, resolved, false),
    [chart, resolved],
  );
  const bigOptions = useMemo<ApexOptions>(
    () => buildOptions(chart, resolved, true),
    [chart, resolved],
  );

  const series = useMemo(() => {
    if (!data) return [] as { name: string; data: [number, number | null][] }[];
    return data.series.map((s) => ({
      name: shortDsName(s.label),
      data: data.timestamps.map((ts, i) => [ts * 1000, s.data[i] ?? null] as [number, number | null]),
    }));
  }, [data]);

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-2 text-sm font-medium text-[var(--color-foreground)]">
          <span className="truncate">{chart.title}</span>
          {fetching && data && (
            <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[var(--color-muted-foreground)]" />
          )}
        </h3>
        <div className="flex shrink-0 items-center gap-2">
          {chart.unit && <span className="text-xs text-[var(--color-muted-foreground)]">{chart.unit}</span>}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setExpanded(true)}
            disabled={!data}
            title="Expand chart"
            aria-label="Expand chart"
            className="text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className={`relative min-h-[260px] transition-opacity ${fetching && data ? 'opacity-60' : ''}`}>
        {loading && !data && (
          <div className="absolute inset-0 flex items-center justify-center text-[var(--color-muted-foreground)]">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/5 p-3 text-xs text-[var(--color-destructive)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="flex-1">
              <div className="font-medium">Failed to load</div>
              <div className="mt-0.5 font-mono text-[11px] opacity-80">{error}</div>
            </div>
          </div>
        )}
        {data && series.length > 0 && (
          <ReactApexChart options={smallOptions} series={series} type={chart.stack ? 'area' : 'line'} height={260} />
        )}
      </div>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-w-[95vw] sm:max-w-5xl xl:max-w-6xl">
          <DialogHeader>
            <DialogTitle className="pr-8 flex items-center gap-2">
              {chart.title}
              {fetching && <Loader2 className="h-3 w-3 animate-spin text-[var(--color-muted-foreground)]" />}
            </DialogTitle>
            <DialogDescription className="font-mono text-[11px]">
              {module}.rrd · {chart.ds.length} series · {data ? data.timestamps.length : '…'} points
            </DialogDescription>
          </DialogHeader>
          <div className="-mx-1 sm:-mx-2">
            {data && series.length > 0 ? (
              <ReactApexChart options={bigOptions} series={series} type={chart.stack ? 'area' : 'line'} height={520} />
            ) : (
              <div className="flex h-[520px] items-center justify-center text-[var(--color-muted-foreground)]">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatY(v: number, unit: string | undefined): string {
  if (!isFinite(v)) return '—';
  if (unit === '%') return v.toFixed(1);
  if (unit === 'bytes/s') {
    if (v < 1024) return v.toFixed(0);
    if (v < 1024 * 1024) return (v / 1024).toFixed(1) + 'K';
    if (v < 1024 * 1024 * 1024) return (v / 1024 / 1024).toFixed(1) + 'M';
    return (v / 1024 / 1024 / 1024).toFixed(2) + 'G';
  }
  if (unit === 'kB' || unit === 'KB') {
    if (v < 1024) return v.toFixed(0) + 'K';
    if (v < 1024 * 1024) return (v / 1024).toFixed(1) + 'M';
    return (v / 1024 / 1024).toFixed(1) + 'G';
  }
  if (Math.abs(v) >= 1000000) return (v / 1000000).toFixed(1) + 'M';
  if (Math.abs(v) >= 1000) return (v / 1000).toFixed(1) + 'K';
  if (Math.abs(v) >= 10) return v.toFixed(0);
  return v.toFixed(2);
}
