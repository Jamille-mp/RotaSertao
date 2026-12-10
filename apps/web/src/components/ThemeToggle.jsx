import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { saveTheme } from '../lib/theme.js';

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  return (
    <button
      type="button"
      className="btn-secondary size-11 min-h-0 shrink-0 p-0"
      aria-label="Modo noturno"
      aria-pressed={dark}
      title={dark ? 'Ativar modo claro' : 'Ativar modo noturno'}
      onClick={() => {
        saveTheme(dark ? 'light' : 'dark');
        setDark(!dark);
      }}
    >
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
