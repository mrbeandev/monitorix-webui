import type { ModuleMeta, ChartSpec, RrdInfo } from '../types.js';

const FIELDS = ['user', 'nice', 'sys', 'iow', 'irq', 'sirq', 'steal', 'guest', 'idle'];
const COLORS = ['#3b82f6', '#06b6d4', '#ef4444', '#f97316', '#eab308', '#a855f7', '#ec4899', '#84cc16', '#475569'];

const meta: ModuleMeta = {
  charts: [],
  expand(info: RrdInfo): ChartSpec[] {
    const cores = new Set<number>();
    for (const dsName of Object.keys(info.ds)) {
      const m = /^proc(\d+)_/.exec(dsName);
      if (m) cores.add(Number(m[1]));
    }
    const out: ChartSpec[] = [];
    for (const n of [...cores].sort((a, b) => a - b)) {
      const ds = FIELDS.map((f) => `proc${n}_${f}`).filter((d) => d in info.ds);
      if (!ds.length) continue;
      out.push({
        id: `cpu${n}`,
        title: `CPU ${n}`,
        ds,
        unit: '%',
        stack: true,
        yMax: 100,
        colors: COLORS.slice(0, ds.length),
      });
    }
    return out;
  },
};

export default meta;
