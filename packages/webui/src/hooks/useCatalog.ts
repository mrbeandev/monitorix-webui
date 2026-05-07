import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Catalog, SystemInfo } from '../lib/types';

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [system, setSystem] = useState<SystemInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ctrl = new AbortController();
    Promise.all([api.system(ctrl.signal), api.catalog(ctrl.signal)])
      .then(([sys, cat]) => {
        setSystem(sys);
        setCatalog(cat);
      })
      .catch((e: unknown) => {
        if ((e as Error).name !== 'AbortError') setError((e as Error).message);
      })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, []);

  return { catalog, system, error, loading };
}
