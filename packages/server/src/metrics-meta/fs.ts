import type { ModuleMeta, ChartSpec, RrdInfo, ConfBlock } from '../types.js';
import { getBlock, getString } from '../conf-parser.js';

function fsList(conf: ConfBlock | undefined): string[][] {
  const block = getBlock(conf, 'fs');
  const list = getBlock(block, 'list');
  if (!list) return [];
  const groups: string[][] = [];
  for (const v of Object.values(list)) {
    if (typeof v !== 'string') continue;
    groups.push(v.split(',').map((s) => s.trim()).filter(Boolean));
  }
  return groups;
}

const meta: ModuleMeta = {
  charts: [],
  expand(info: RrdInfo, conf: ConfBlock): ChartSpec[] {
    const groups = fsList(conf);
    const out: ChartSpec[] = [];
    for (let g = 0; g < Math.max(groups.length, 1); g++) {
      const mounts = groups[g] ?? [];
      const usageDs: string[] = [];
      const ioDs: string[] = [];
      const usageLabels: string[] = [];
      for (let m = 0; m < 8; m++) {
        const useKey = `fs${g}_use${m}`;
        const ioaKey = `fs${g}_ioa${m}`;
        const timKey = `fs${g}_tim${m}`;
        if (useKey in info.ds) {
          usageDs.push(useKey);
          usageLabels.push(mounts[m] ?? `slot${m}`);
        }
        if (ioaKey in info.ds) ioDs.push(ioaKey);
        if (timKey in info.ds) ioDs.push(timKey);
      }
      if (usageDs.length) {
        out.push({
          id: `usage-${g}`,
          title: groups.length > 1 ? `Filesystem usage (group ${g + 1})` : 'Filesystem usage',
          ds: usageDs,
          unit: '%',
          yMax: 100,
        });
      }
      if (ioDs.length) {
        out.push({
          id: `io-${g}`,
          title: groups.length > 1 ? `Filesystem I/O (group ${g + 1})` : 'Filesystem I/O',
          ds: ioDs,
        });
      }
    }
    return out;
  },
};

export default meta;
