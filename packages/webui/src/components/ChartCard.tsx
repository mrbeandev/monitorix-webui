import { useMemo } from 'react';
import ReactApexChart from 'react-apexcharts';
import type { ApexOptions } from 'apexcharts';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useSeries } from '../hooks/useSeries';
import type { ChartSpec, TimeRange } from '../lib/types';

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
  // strip "module_" or "moduleN_" prefix for cleaner legend
  return ds.replace(/^[a-z]+\d*_/, '');
}

export default function ChartCard({ module, chart, range, refreshSec }: Props) {
  const { data, error, loading, fetching } = useSeries(module, chart.id, range, refreshSec);

  const options = useMemo<ApexOptions>(() => {
    const colors = chart.colors ?? DEFAULT_PALETTE.slice(0, chart.ds.length);
    return {
      chart: {
        type: chart.stack ? 'area' : 'line',
        stacked: chart.stack ?? false,
        toolbar: { show: true, tools: { download: true, selection: false, zoom: true, zoomin: true, zoomout: true, pan: true, reset: true } },
        animations: { enabled: false },
        background: 'transparent',
        fontFamily: 'inherit',
        zoom: { enabled: true, type: 'x', autoScaleYaxis: true },
      },
      theme: { mode: 'dark' },
      colors,
      stroke: { curve: 'smooth', width: chart.stack ? 1 : 2 },
      fill: chart.stack
        ? { type: 'gradient', gradient: { opacityFrom: 0.55, opacityTo: 0.15, shadeIntensity: 1 } }
        : { type: 'solid', opacity: 1 },
      dataLabels: { enabled: false },
      grid: {
        borderColor: '#27272a',
        strokeDashArray: 3,
        xaxis: { lines: { show: false } },
        padding: { left: 8, right: 8, top: 0, bottom: 0 },
      },
      xaxis: {
        type: 'datetime',
        labels: { style: { colors: '#71717a', fontSize: '11px' }, datetimeUTC: false },
        axisBorder: { color: '#27272a' },
        axisTicks: { color: '#27272a' },
      },
      yaxis: {
        labels: {
          style: { colors: '#71717a', fontSize: '11px' },
          formatter: (v: number) => formatY(v, chart.unit),
        },
        min: chart.yMin,
        max: chart.yMax,
      },
      legend: {
        position: 'bottom',
        horizontalAlign: 'left',
        labels: { colors: '#a1a1aa' },
        fontSize: '12px',
        markers: { strokeWidth: 0 },
      },
      tooltip: {
        theme: 'dark',
        x: { format: 'MMM dd HH:mm:ss' },
        y: { formatter: (v) => (v == null ? '—' : `${formatY(v, chart.unit)}${chart.unit ? ' ' + chart.unit : ''}`) },
      },
    };
  }, [chart]);

  const series = useMemo(() => {
    if (!data) return [] as { name: string; data: [number, number | null][] }[];
    return data.series.map((s) => ({
      name: shortDsName(s.label),
      data: data.timestamps.map((ts, i) => [ts * 1000, s.data[i] ?? null] as [number, number | null]),
    }));
  }, [data]);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-medium text-zinc-200">
          {chart.title}
          {fetching && data && (
            <Loader2 className="h-3 w-3 animate-spin text-zinc-500" />
          )}
        </h3>
        {chart.unit && <span className="text-xs text-zinc-500">{chart.unit}</span>}
      </div>
      <div className={`relative min-h-[260px] transition-opacity ${fetching && data ? 'opacity-60' : ''}`}>
        {loading && !data && (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="flex-1">
              <div className="font-medium">Failed to load</div>
              <div className="mt-0.5 font-mono text-[11px] text-red-400/80">{error}</div>
            </div>
          </div>
        )}
        {data && series.length > 0 && (
          <ReactApexChart options={options} series={series} type={chart.stack ? 'area' : 'line'} height={260} />
        )}
      </div>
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
