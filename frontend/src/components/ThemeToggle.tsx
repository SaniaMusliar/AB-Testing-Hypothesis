// src/components/ThemeToggle.tsx
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
  return (
    <button onClick={toggleTheme} className="theme-toggle-btn" title="Toggle theme">
      <span style={{ fontSize: 15 }}>{isLight ? '☀' : '☾'}</span>
      <span>{isLight ? 'Light Theme' : 'Dark Theme'}</span>
    </button>
  );
}
