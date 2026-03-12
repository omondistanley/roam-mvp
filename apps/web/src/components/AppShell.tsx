import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { TabBar } from './TabBar';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';

const TAB_PATHS = ['/home', '/plans', '/inbox', '/profile', '/ingest'];

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const api = useRoamApi();
  const { theme: c, mode, setMode } = useTheme();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const showTabBar = TAB_PATHS.some((p) => location.pathname === p);
  const isLoginOrOnboard = location.pathname === '/login' || location.pathname === '/onboard';

  useEffect(() => {
    if (isLoginOrOnboard || !showTabBar) return;
    api.notifications
      .list()
      .then((list) => setUnreadCount((list || []).filter((n) => !n.read).length))
      .catch(() => setUnreadCount(0));
  }, [api.notifications, isLoginOrOnboard, showTabBar, location.pathname]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: c.bg,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {!isLoginOrOnboard && (
        <div
          style={{
            padding: '4px 24px 14px',
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(171,161,198,0.15)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: c.text }}>roam</span>
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 7,
                color: c.textMuted,
                letterSpacing: 3,
                textTransform: 'uppercase',
              }}
            >
              beta
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 4,
              fontSize: 16,
              color: c.textMuted,
            }}
            aria-label="Toggle theme"
          >
            {mode === 'dark' ? '☀' : '☽'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/inbox')}
            style={{
              position: 'relative',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 4,
              fontSize: 17,
              color: c.textMuted,
            }}
            aria-label="Inbox"
          >
            ◎
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  minWidth: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: c.pinkDeep,
                  border: '1.5px solid white',
                  fontSize: 9,
                  fontFamily: "'DM Mono', monospace",
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 3px',
                }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      )}
      {!isLoginOrOnboard && showTabBar && (
        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 8,
            color: c.textMuted,
            letterSpacing: 0.8,
            marginTop: 1,
            padding: '0 24px 4px',
          }}
        >
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      )}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Outlet />
      </div>
      {showTabBar && <TabBar />}
    </div>
  );
}
