import { Hono } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { Catalog, Config, SeriesResponse } from './types.js';
import { parseMonitorixConf } from './conf-parser.js';
import { rrdtoolVersion, rrdInfo, rrdXport } from './rrd.js';
import { buildCatalog } from './catalog.js';
import { basicAuth } from './auth.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

function resolveStaticDir(): string {
  const candidates = [
    resolve(__dirname, '../static'),
    resolve(__dirname, '../../static'),
    resolve(process.cwd(), 'packages/server/static'),
  ];
  for (const p of candidates) {
    if (existsSync(join(p, 'index.html'))) return p;
  }
  return candidates[0]!;
}

export async function createApp(cfg: Config) {
  const conf = await parseMonitorixConf(cfg.confPath);
  const rrdVer = await rrdtoolVersion(cfg.rrdtoolBin);

  // Catalog is expensive to compute (one rrdtool spawn per module) so we cache it.
  // TTL of 60s strikes a balance: cheap pageloads, but new RRDs/DSes show up within a minute.
  const CATALOG_TTL_MS = 60_000;
  let cache: { catalog: Catalog; expiresAt: number } | null = null;
  let inFlight: Promise<Catalog> | null = null;

  async function getCatalog(): Promise<Catalog> {
    const now = Date.now();
    if (cache && cache.expiresAt > now) return cache.catalog;
    if (inFlight) return inFlight;
    inFlight = (async () => {
      const catalog = await buildCatalog({ conf, rrdtoolBin: cfg.rrdtoolBin, rrdPathOverride: cfg.rrdPath });
      cache = { catalog, expiresAt: Date.now() + CATALOG_TTL_MS };
      return catalog;
    })().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  // Warm the catalog at startup so the first page load doesn't pay the build cost.
  // We don't await — server can start serving while it warms in the background.
  getCatalog().catch((e) => {
    process.stderr.write(`[catalog] warm-up failed: ${(e as Error).message}\n`);
  });

  const app = new Hono();

  // mount under base path
  const router = new Hono();
  router.use('*', basicAuth(cfg.basicAuth));

  router.get('/healthz', (c) => c.json({ ok: true }));

  router.get('/api/system', async (c) => {
    const catalog = await getCatalog();
    let graphCount = 0;
    for (const cat of catalog.categories) {
      for (const m of cat.modules) graphCount += m.charts.length;
    }
    return c.json({
      hostname: catalog.hostname,
      monitorixTitle: catalog.monitorixTitle,
      rrdtoolVersion: rrdVer,
      baseLib: catalog.baseLib,
      basePath: cfg.basePath,
      refreshSec: cfg.refreshSec,
      graphCount,
    });
  });

  router.get('/api/catalog', async (c) => {
    const catalog = await getCatalog();
    return c.json(catalog);
  });

  router.get('/api/series/:module/:chartId', async (c) => {
    const moduleName = c.req.param('module');
    const chartId = c.req.param('chartId');
    const from = c.req.query('from') ?? 'now-6h';
    const to = c.req.query('to') ?? 'now';
    const stepParam = c.req.query('step');

    const catalog = await getCatalog();
    let mod = null;
    let chart = null;
    for (const cat of catalog.categories) {
      for (const m of cat.modules) {
        if (m.name === moduleName) {
          mod = m;
          chart = m.charts.find((ch) => ch.id === chartId) ?? null;
        }
      }
    }
    if (!mod) return c.json({ error: `module not found: ${moduleName}` }, 404);
    if (!chart) return c.json({ error: `chart not found: ${chartId}` }, 404);
    if (!mod.hasRrd) return c.json({ error: 'rrd not found' }, 404);

    const rrdFile = join(catalog.baseLib, `${moduleName}.rrd`);
    const xport = await rrdXport(cfg.rrdtoolBin, {
      file: rrdFile,
      ds: chart.ds,
      from,
      to,
      step: stepParam ? Number(stepParam) : undefined,
    });

    const timestamps = xport.rows.map((r) => r[0]);
    const series = chart.ds.map((dsName, i) => ({
      name: dsName,
      label: dsName,
      data: xport.rows.map((row) => (row[i + 1] ?? null) as number | null),
    }));

    const resp: SeriesResponse = {
      module: moduleName,
      chartId,
      title: chart.title,
      unit: chart.unit,
      step: xport.step,
      from: xport.start,
      to: xport.end,
      timestamps,
      series,
    };
    return c.json(resp);
  });

  router.get('/api/latest/:module', async (c) => {
    const moduleName = c.req.param('module');
    const dsParam = c.req.query('ds');
    if (!dsParam) return c.json({ error: 'missing ds query param' }, 400);
    const ds = dsParam.split(',').map((s) => s.trim()).filter(Boolean);
    if (!ds.length) return c.json({ error: 'no ds specified' }, 400);

    const catalog = await getCatalog();
    const rrdFile = join(catalog.baseLib, `${moduleName}.rrd`);
    const xport = await rrdXport(cfg.rrdtoolBin, { file: rrdFile, ds, from: 'now-15m', to: 'now' });

    const latest: Record<string, number | null> = {};
    for (let i = 0; i < ds.length; i++) {
      const name = ds[i]!;
      let v: number | null = null;
      for (let r = xport.rows.length - 1; r >= 0; r--) {
        const cell = xport.rows[r]?.[i + 1];
        if (cell !== null && cell !== undefined && Number.isFinite(cell)) {
          v = cell;
          break;
        }
      }
      latest[name] = v;
    }
    return c.json({ module: moduleName, latest });
  });

  router.get('/api/raw/:module', async (c) => {
    const moduleName = c.req.param('module');
    const from = c.req.query('from') ?? 'now-6h';
    const to = c.req.query('to') ?? 'now';
    const catalog = await getCatalog();
    let baseLib = catalog.baseLib;
    let found = false;
    for (const cat of catalog.categories) {
      for (const m of cat.modules) if (m.name === moduleName) found = true;
    }
    if (!found) return c.json({ error: `module not found: ${moduleName}` }, 404);
    const rrdFile = join(baseLib, `${moduleName}.rrd`);
    const info = await rrdInfo(cfg.rrdtoolBin, rrdFile);
    const ds = Object.keys(info.ds);
    if (!ds.length) return c.json({ error: 'no DSes in rrd' }, 500);
    const xport = await rrdXport(cfg.rrdtoolBin, { file: rrdFile, ds, from, to });
    return c.json({
      module: moduleName,
      step: xport.step,
      from: xport.start,
      to: xport.end,
      timestamps: xport.rows.map((r) => r[0]),
      series: ds.map((d, i) => ({
        name: d,
        label: d,
        data: xport.rows.map((row) => (row[i + 1] ?? null) as number | null),
      })),
    });
  });

  // static SPA — fall through after API
  const staticDir = resolveStaticDir();
  const staticServe = serveStatic({ root: staticDir });
  router.use('*', staticServe);
  // SPA fallback
  router.get('*', (c) => {
    const indexPath = join(staticDir, 'index.html');
    if (!existsSync(indexPath)) {
      return c.text('Web UI assets not built. Run `npm run build:webui` first.', 500);
    }
    return c.html(readFileSync(indexPath, 'utf8'));
  });

  if (cfg.basePath && cfg.basePath !== '/') {
    app.route(cfg.basePath, router);
  } else {
    app.route('/', router);
  }
  return app;
}
