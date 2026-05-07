import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { SeriesResponse, TimeRange } from '../lib/types';

export function useSeries(
  moduleName: string,
  chartId: string,
  range: TimeRange,
  refreshSec: number,
) {
  const [data, setData] = useState<SeriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const ctrlRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFetching(true);
    const fetchOnce = (markFetching = false) => {
      ctrlRef.current?.abort();
      const ctrl = new AbortController();
      ctrlRef.current = ctrl;
      setError(null);
      if (markFetching) setFetching(true);
      api
        .series(moduleName, chartId, range.from, range.to, ctrl.signal)
        .then((d) => {
          if (!cancelled) setData(d);
        })
        .catch((e: unknown) => {
          if (cancelled) return;
          if ((e as Error).name === 'AbortError') return;
          setError((e as Error).message);
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
            setFetching(false);
          }
        });
    };
    fetchOnce(false);
    if (refreshSec > 0) {
      const id = window.setInterval(() => fetchOnce(true), refreshSec * 1000);
      return () => {
        cancelled = true;
        ctrlRef.current?.abort();
        clearInterval(id);
      };
    }
    return () => {
      cancelled = true;
      ctrlRef.current?.abort();
    };
  }, [moduleName, chartId, range.from, range.to, refreshSec]);

  return { data, error, loading, fetching };
}
