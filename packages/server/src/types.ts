export interface Config {
  rrdPath: string | undefined;
  confPath: string;
  port: number;
  host: string;
  basePath: string;
  basicAuth: string | null;
  refreshSec: number;
  rrdtoolBin: string;
}

export type ConfBlock = { [key: string]: string | ConfBlock };

export interface RrdInfo {
  filename: string;
  step: number;
  lastUpdate: number;
  ds: { [name: string]: { type: string; min?: number; max?: number } };
  rraCount: number;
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

export interface ModuleMeta {
  charts: ChartSpec[];
  summary?: SummarySpec[];
  expand?: (info: RrdInfo, conf: ConfBlock) => ChartSpec[];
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
