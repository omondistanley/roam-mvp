import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

const tabs = [
  { id: 'home', path: '/home', label: 'home' },
  { id: 'plans', path: '/plans', label: 'plans' },
  { id: 'inbox', path: '/inbox', label: 'inbox' },
  { id: 'profile', path: '/profile', label: 'profile' },
];

export function TabBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme: c } = useTheme();
  const current = tabs.find((t) => t.path === location.pathname)?.id ?? 'home';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '8px 0 14px',
        background: c.bg,
        borderTop: '1px solid rgba(171,161,198,0.15)',
      }}
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => navigate(t.path)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 3,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: current === t.id ? c.loganDark : c.textMuted,
            padding: '0 10px',
            fontFamily: "'DM Mono', monospace",
            fontSize: 8,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
          }}
        >
          {t.label}
          {current === t.id && (
            <div
              style={{
                width: 3,
                height: 3,
                borderRadius: '50%',
                background: c.loganDark,
              }}
            />
          )}
        </button>
      ))}
    </div>
  );
}
