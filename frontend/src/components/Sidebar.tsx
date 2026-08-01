import { NavLink } from 'react-router-dom';
import { Home, Settings, BookOpen, BarChart3, Upload, FolderOpen, Sun, Moon } from 'lucide-react';
import { useTheme } from '../App';

const navItems = [
  { path: '/', label: 'Home', Icon: Home, exact: true },
  { path: '/methodology', label: 'Methodology', Icon: Settings },
  { path: '/statistical-guide', label: 'Statistical Guide', Icon: BookOpen },
  { path: '/comparison', label: 'Sample Analysis', Icon: BarChart3 },
  { path: '/upload', label: 'Upload Dataset', Icon: Upload },
  { path: '/datasets', label: 'My Datasets', Icon: FolderOpen },
];

export default function Sidebar() {
  const { theme, toggleTheme } = useTheme();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 z-50 flex flex-col"
      style={{
        background: 'var(--bg-card)',
        borderRight: '1px solid var(--border-color)',
        backdropFilter: 'blur(12px)'
      }}>

      {/* Logo */}
      <div className="px-6 py-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold pulse-glow"
            style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}>
            AB
          </div>
          <div>
            <p className="text-sm font-bold gradient-text leading-tight">A/B Testing</p>
            <p className="text-xs leading-tight" style={{ color: 'var(--text-muted)' }}>Analytics Dashboard</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="text-xs font-semibold uppercase tracking-widest px-3 mb-3" style={{ color: 'var(--text-muted)' }}>Navigation</p>
        {navItems.map(({ path, label, Icon, exact }) => (
          <NavLink
            key={path}
            to={path}
            end={exact}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 nav-link"
            style={({ isActive }) => isActive ? {
              background: 'linear-gradient(135deg, rgba(99,132,255,0.15), rgba(167,139,250,0.08))',
              border: '1px solid rgba(99,132,255,0.25)',
              color: 'var(--text-primary)',
              fontWeight: 500,
            } : {
              border: '1px solid transparent',
              color: 'var(--text-secondary)',
            }}
          >
            <Icon size={17} strokeWidth={2} style={{ opacity: 0.85, flexShrink: 0 }} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm nav-link"
          style={{ border: '1px solid var(--border-color)', color: 'var(--text-secondary)', background: 'transparent', cursor: 'pointer' }}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>A/B Test + Hypothesis • 2026</p>
      </div>
    </aside>
  );
}