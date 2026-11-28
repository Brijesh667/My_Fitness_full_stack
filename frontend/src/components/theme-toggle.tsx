import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/theme-provider';
import { cn } from '@/lib/utils';

export function ThemeToggle({ onDark = false }: { onDark?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-11 w-11 items-center justify-center rounded-full transition-colors',
        onDark
          ? 'text-white/65 hover:bg-white/[0.08] hover:text-white'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      )}
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
