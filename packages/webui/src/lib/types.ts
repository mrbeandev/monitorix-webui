export interface SystemInfo {
  hostname: string;
  monitorixTitle: string;
  rrdtoolVersion: string | null;
  baseLib: string;
  basePath: string;
  refreshSec: number;
  graphCount: number;
}

export interface ChartSpec {
  id: string;
  title: string;
  ds: string[];
  unit?: string;
  stack?: boolean;
  yMin?: number;
  yMax?: number;
  colors?: string[];
  description?: string;
}

export interface SummarySpec {
  label: string;
  ds: string;
  format?: 'number' | 'int' | 'percent' | 'bytes' | 'duration';
  unit?: string;
}

export interface CatalogModule {
  name: string;
  title: string;
  enabled: boolean;
  hasRrd: boolean;
  tier: 1 | 2;
  charts: ChartSpec[];
  summary?: SummarySpec[];
}

export interface CatalogCategory {
  name: string;
  modules: CatalogModule[];
}

export interface Catalog {
  hostname: string;
  baseLib: string;
  monitorixTitle: string;
  categories: CatalogCategory[];
}

export interface SeriesResponse {
  module: string;
  chartId: string;
  title: string;
  unit?: string;
  step: number;
  from: number;
  to: number;
  timestamps: number[];
  series: { name: string; label: string; data: (number | null)[] }[];
}

export type TimeRangeKey = '1h' | '6h' | '24h' | '7d' | '30d' | 'custom';

export interface TimeRange {
  key: TimeRangeKey;
  from: string;
  to: string;
}
