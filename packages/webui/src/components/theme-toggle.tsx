import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme, type Theme } from './theme-provider';
import { cn } from '@/lib/utils';

const ORDER: Theme[] = ['light', 'dark', 'system'];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const next = () => {
    const idx = ORDER.indexOf(theme);
    setTheme(ORDER[(idx + 1) % ORDER.length]!);
  };

  const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;
  const label = theme === 'light' ? 'Light theme' : theme === 'dark' ? 'Dark theme' : 'System theme';

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={next}
      title={`${label} — click to cycle`}
      aria-label={label}
      className={cn('text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]')}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}
