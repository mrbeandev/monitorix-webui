import { clsx } from 'clsx';
import { CircleDot, CircleSlash } from 'lucide-react';
import type { Catalog } from '../lib/types';

interface Props {
  catalog: Catalog | null;
  selected: string | null;
  onSelect: (name: string) => void;
}

export default function Sidebar({ catalog, selected, onSelect }: Props) {
  if (!catalog) {
    return (
      <aside className="w-60 border-r border-zinc-800/80 bg-zinc-950 p-4 text-xs text-zinc-500">
        Loading catalog…
      </aside>
    );
  }

  const visibleCategories = catalog.categories
    .map((c) => ({ ...c, modules: c.modules.filter((m) => m.enabled || m.hasRrd) }))
    .filter((c) => c.modules.length > 0);

  return (
    <aside className="w-60 shrink-0 overflow-y-auto border-r border-zinc-800/80 bg-zinc-950">
      <nav className="p-3">
        {visibleCategories.map((cat) => (
          <div key={cat.name} className="mb-4">
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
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
                      className={clsx(
                        'group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition',
                        active
                          ? 'bg-blue-500/10 text-blue-300 ring-1 ring-blue-500/30'
                          : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100',
                      )}
                      title={inactive ? 'No RRD file yet — module enabled but no data' : mod.title}
                    >
                      {inactive ? (
                        <CircleSlash className="h-3 w-3 shrink-0 text-zinc-600" />
                      ) : (
                        <CircleDot
                          className={clsx(
                            'h-3 w-3 shrink-0',
                            mod.tier === 1 ? 'text-emerald-400' : 'text-zinc-500',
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
    </aside>
  );
}
