import { CircleDot, CircleSlash } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Catalog } from '@/lib/types';

interface Props {
  catalog: Catalog | null;
  selected: string | null;
  onSelect: (name: string) => void;
}

export default function SidebarContent({ catalog, selected, onSelect }: Props) {
  if (!catalog) {
    return (
      <div className="p-4 text-xs text-[var(--color-muted-foreground)]">Loading catalog…</div>
    );
  }

  const visibleCategories = catalog.categories
    .map((c) => ({ ...c, modules: c.modules.filter((m) => m.enabled || m.hasRrd) }))
    .filter((c) => c.modules.length > 0);

  return (
    <nav className="p-3">
      {visibleCategories.map((cat) => (
        <div key={cat.name} className="mb-4">
          <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
            {cat.name}
          </div>
          <ul className="flex flex-col gap-0.5">
            {cat.modules.map((mod) => {
              const active = selected === mod.name;
              const inactive = !mod.hasRrd;
              return (
                <li key={mod.name}>
                  <button
                    type="button"
                    onClick={() => onSelect(mod.name)}
                    className={cn(
                      'group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition',
                      active
                        ? 'bg-[color-mix(in_oklch,var(--color-brand)_15%,transparent)] text-[var(--color-brand)] ring-1 ring-[color-mix(in_oklch,var(--color-brand)_35%,transparent)]'
                        : 'text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)] hover:text-[var(--color-foreground)]',
                    )}
                    title={inactive ? 'No RRD file yet — module enabled but no data' : mod.title}
                  >
                    {inactive ? (
                      <CircleSlash className="h-3 w-3 shrink-0 opacity-50" />
                    ) : (
                      <CircleDot
                        className={cn(
                          'h-3 w-3 shrink-0',
                          mod.tier === 1 ? 'text-[var(--color-success)]' : 'opacity-60',
                        )}
                      />
                    )}
                    <span className="truncate">{mod.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
