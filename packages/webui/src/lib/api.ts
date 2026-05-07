import type { Catalog, SeriesResponse, SystemInfo } from './types';

async function jsonFetch<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText}${text ? ` — ${text}` : ''}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  system: (signal?: AbortSignal) => jsonFetch<SystemInfo>('/api/system', signal),
  catalog: (signal?: AbortSignal) => jsonFetch<Catalog>('/api/catalog', signal),
  series: (
    moduleName: string,
    chartId: string,
    from: string,
    to: string,
    signal?: AbortSignal,
  ) =>
    jsonFetch<SeriesResponse>(
      `/api/series/${encodeURIComponent(moduleName)}/${encodeURIComponent(chartId)}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      signal,
    ),
  latest: (moduleName: string, ds: string[], signal?: AbortSignal) =>
    jsonFetch<{ module: string; latest: Record<string, number | null> }>(
      `/api/latest/${encodeURIComponent(moduleName)}?ds=${encodeURIComponent(ds.join(','))}`,
      signal,
    ),
};
