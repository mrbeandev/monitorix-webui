import { Activity, Server } from 'lucide-react';
import type { SystemInfo } from '../lib/types';

interface Props {
  system: SystemInfo | null;
}

export default function Header({ system }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className="flex items-center gap-3 px-5 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/30">
          <Activity className="h-4 w-4 text-blue-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
            {system?.monitorixTitle && system.monitorixTitle !== 'Place a title here'
              ? system.monitorixTitle
              : 'Monitorix'}
          </h1>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Server className="h-3 w-3" />
            <span className="truncate">{system?.hostname ?? '...'}</span>
            {system?.rrdtoolVersion ? (
              <>
                <span className="text-zinc-700">·</span>
                <span className="font-mono">rrdtool {system.rrdtoolVersion}</span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
