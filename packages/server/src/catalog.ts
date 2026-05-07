import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';
import type { Catalog, CatalogCategory, CatalogModule, ChartSpec, ConfBlock, RrdInfo, SummarySpec } from './types.js';
import { getEnabledModules, getGraphTitles, getString } from './conf-parser.js';
import { getModuleMeta, isTier1 } from './metrics-meta/index.js';
import { rrdInfo } from './rrd.js';

const CATEGORIES: { name: string; modules: string[] }[] = [
  { name: 'System', modules: ['system', 'kern', 'proc'] },
  { name: 'Memory & power', modules: ['amdenergy', 'intelrapl'] },
  { name: 'Sensors', modules: ['hptemp', 'lmsens', 'gensens', 'ipmi', 'ambsens'] },
  { name: 'GPU', modules: ['amdgpu', 'nvidiagpu', 'nvidia'] },
  { name: 'Storage', modules: ['disk', 'nvme', 'fs', 'zfs', 'du'] },
  { name: 'Network', modules: ['net', 'netstat', 'tinyproxy', 'tc', 'port', 'int'] },
  { name: 'Virtualization', modules: ['libvirt'] },
  { name: 'Activity', modules: ['process', 'serv', 'user'] },
  { name: 'Mail & web', modules: ['mail', 'ftp', 'apache', 'nginx', 'lighttpd', 'pagespeed', 'squid'] },
  { name: 'Databases & cache', modules: ['mysql', 'pgsql', 'mongodb', 'varnish', 'phpapc', 'memcached', 'redis', 'phpfpm'] },
  { name: 'Network services', modules: ['nfss', 'nfsc', 'bind', 'unbound', 'ntp', 'chrony', 'fail2ban'] },
  { name: 'Streaming & UPS', modules: ['icecast', 'wowza', 'apcupsd', 'nut', 'verlihub'] },
  { name: 'Misc', modules: ['raspberrypi'] },
];

export interface BuildCatalogOptions {
  conf: ConfBlock;
  rrdtoolBin: string;
  rrdPathOverride?: string;
}

async function fileReadable(path: string): Promise<boolean> {
  try {
    await access(path, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

export async function buildCatalog(opts: BuildCatalogOptions): Promise<Catalog> {
  const { conf, rrdtoolBin, rrdPathOverride } = opts;
  const baseLib = rrdPathOverride ?? getString(conf, 'base_lib') ?? '/var/lib/monitorix/';
  const monitorixTitle = getString(conf, 'title') ?? 'Monitorix';
  const hostname = getString(conf, 'hostname') || (await import('node:os')).hostname();

  const enabled = getEnabledModules(conf);
  const titles = getGraphTitles(conf);

  const orderedKnown = new Set<string>();
  CATEGORIES.forEach((c) => c.modules.forEach((m) => orderedKnown.add(m)));

  const allModuleNames = new Set<string>([...enabled.keys(), ...titles.keys()]);
  const extraModules = [...allModuleNames].filter((m) => !orderedKnown.has(m)).sort();
  const categories: CatalogCategory[] = [];

  for (const cat of CATEGORIES) {
    const modules: CatalogModule[] = [];
    for (const name of cat.modules) {
      if (!enabled.has(name) && !titles.has(name)) continue;
      const m = await buildModule(name, conf, baseLib, titles, enabled, rrdtoolBin);
      modules.push(m);
    }
    if (modules.length) categories.push({ name: cat.name, modules });
  }
  if (extraModules.length) {
    const modules: CatalogModule[] = [];
    for (const name of extraModules) {
      const m = await buildModule(name, conf, baseLib, titles, enabled, rrdtoolBin);
      modules.push(m);
    }
    categories.push({ name: 'Other', modules });
  }

  return { hostname, baseLib, monitorixTitle, categories };
}

async function buildModule(
  name: string,
  conf: ConfBlock,
  baseLib: string,
  titles: Map<string, string>,
  enabled: Map<string, boolean>,
  rrdtoolBin: string,
): Promise<CatalogModule> {
  const title = titles.get(name) ?? name;
  const isEnabled = enabled.get(name) ?? false;
  const rrdPath = join(baseLib, `${name}.rrd`);
  const hasRrd = await fileReadable(rrdPath);

  let charts: ChartSpec[] = [];
  let summary: SummarySpec[] | undefined;
  const tier: 1 | 2 = isTier1(name) ? 1 : 2;

  if (hasRrd) {
    let info: RrdInfo | null = null;
    try {
      info = await rrdInfo(rrdtoolBin, rrdPath);
    } catch (e) {
      process.stderr.write(`[catalog] rrdtool info failed for ${name}: ${(e as Error).message}\n`);
    }
    if (info) {
      const meta = getModuleMeta(name);
      if (meta) {
        const fromCharts = meta.charts.filter((c) => c.ds.every((d) => d in info!.ds));
        const expanded = meta.expand ? meta.expand(info, conf) : [];
        charts = [...fromCharts, ...expanded];
        summary = meta.summary?.filter((s) => s.ds in info!.ds);
      } else {
        charts = fallbackCharts(info);
      }
    }
  }

  return { name, title, enabled: isEnabled, hasRrd, tier, charts, summary };
}

function fallbackCharts(info: RrdInfo): ChartSpec[] {
  const dsNames = Object.keys(info.ds);
  if (!dsNames.length) return [];

  const groups = new Map<string, string[]>();
  for (const name of dsNames) {
    const m = /^([a-z]+)(\d*)_(.+)$/.exec(name);
    const key = m ? `${m[1]}_${m[3]}` : 'all';
    const arr = groups.get(key) ?? [];
    arr.push(name);
    groups.set(key, arr);
  }

  if (groups.size === 1) {
    return [{ id: 'all', title: 'All metrics', ds: dsNames }];
  }

  const out: ChartSpec[] = [];
  let i = 0;
  for (const [key, ds] of groups) {
    out.push({ id: `g${i++}`, title: key.replace(/_/g, ' '), ds });
  }
  return out;
}
