import { Moon, Sun } from 'lucide-react';
import { toggleTheme, useTheme } from '../../lib/theme';
import { Button } from '../ui/Button';

export function ThemeButton() {
  const isDark = useTheme() === 'dark';
  const label = isDark ? 'Use light theme' : 'Use dark theme';
  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} onClick={toggleTheme}>
      {isDark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </Button>
  );
}
