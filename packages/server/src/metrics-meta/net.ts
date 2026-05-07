import type { ModuleMeta, ChartSpec, RrdInfo, ConfBlock } from '../types.js';
import { getBlock, getString } from '../conf-parser.js';

function ifaceNames(conf: ConfBlock | undefined): string[] {
  const block = getBlock(conf, 'net');
  const list = getString(block, 'list');
  if (!list) return [];
  return list.split(',').map((s) => s.trim()).filter(Boolean);
}

const meta: ModuleMeta = {
  charts: [],
  expand(info: RrdInfo, conf: ConfBlock): ChartSpec[] {
    const names = ifaceNames(conf);
    const indices = new Set<number>();
    for (const ds of Object.keys(info.ds)) {
      const m = /^net(\d+)_/.exec(ds);
      if (m) indices.add(Number(m[1]));
    }
    const out: ChartSpec[] = [];
    for (const idx of [...indices].sort((a, b) => a - b)) {
      const display = names[idx] ?? `net${idx}`;
      const bytesIn = `net${idx}_bytes_in`;
      const bytesOut = `net${idx}_bytes_out`;
      if (bytesIn in info.ds && bytesOut in info.ds) {
        out.push({
          id: `${display}-throughput`,
          title: `${display} throughput`,
          ds: [bytesIn, bytesOut],
          unit: 'bytes/s',
          colors: ['#22c55e', '#3b82f6'],
        });
      }
      const packsIn = `net${idx}_packs_in`;
      const packsOut = `net${idx}_packs_out`;
      if (packsIn in info.ds && packsOut in info.ds) {
        out.push({
          id: `${display}-packets`,
          title: `${display} packets/s`,
          ds: [packsIn, packsOut],
          colors: ['#22c55e', '#3b82f6'],
        });
      }
      const errIn = `net${idx}_error_in`;
      const errOut = `net${idx}_error_out`;
      if (errIn in info.ds || errOut in info.ds) {
        const dsList = [errIn, errOut].filter((d) => d in info.ds);
        out.push({
          id: `${display}-errors`,
          title: `${display} errors/s`,
          ds: dsList,
          colors: ['#ef4444', '#f97316'],
        });
      }
    }
    return out;
  },
};

export default meta;
