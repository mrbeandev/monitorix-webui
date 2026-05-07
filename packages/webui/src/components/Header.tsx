import { Activity, Menu, Server } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './theme-toggle';
import type { SystemInfo } from '@/lib/types';

interface Props {
  system: SystemInfo | null;
  onOpenSidebar: () => void;
}

export default function Header({ system, onOpenSidebar }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-background)_85%,transparent)] backdrop-blur-md">
      <div className="flex items-center gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
        <Button
          variant="ghost"
          size="icon-sm"
          className="md:hidden text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
          onClick={onOpenSidebar}
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_oklch,var(--color-brand)_15%,transparent)] ring-1 ring-[color-mix(in_oklch,var(--color-brand)_30%,transparent)]">
          <Activity className="h-4 w-4 text-[var(--color-brand)]" />
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-semibold tracking-tight">
            {system?.monitorixTitle && system.monitorixTitle !== 'Place a title here'
              ? system.monitorixTitle
              : 'Monitorix'}
          </h1>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-muted-foreground)]">
            <Server className="h-3 w-3 shrink-0" />
            <span className="truncate">{system?.hostname ?? '...'}</span>
            {system?.rrdtoolVersion ? (
              <>
                <span className="hidden sm:inline opacity-50">·</span>
                <span className="hidden sm:inline font-mono">rrdtool {system.rrdtoolVersion}</span>
              </>
            ) : null}
          </div>
        </div>

        <ThemeToggle />
      </div>
    </header>
  );
}
