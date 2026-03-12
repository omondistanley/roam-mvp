import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import type { LiveNotification } from '../live/types';

function timeAgo(iso: string): string {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  } catch {
    return '';
  }
}

export function InboxScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [notifs, setNotifs] = useState<LiveNotification[]>([]);

  const load = useCallback(async () => {
    try {
      const list = await api.notifications.list();
      setNotifs(list || []);
    } catch {
      setNotifs([]);
    }
  }, [api.notifications]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      load();
    } catch {
      // ignore
    }
  };

  const unread = notifs.filter((n) => !n.read).length;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div
        style={{
          padding: '4px 24px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(171,161,198,0.15)',
        }}
      >
        <div>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: c.text }}>inbox</div>
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              color: c.textMuted,
              letterSpacing: 1,
              marginTop: 1,
            }}
          >
            {unread} unread
          </div>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            style={{
              padding: '6px 12px',
              background: 'rgba(223,221,242,0.5)',
              border: '1px solid rgba(171,161,198,0.3)',
              borderRadius: 8,
              fontFamily: "'DM Mono', monospace",
              fontSize: 7.5,
              color: c.loganDark,
              cursor: 'pointer',
            }}
          >
            mark all read
          </button>
        )}
      </div>
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 18px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {notifs.length === 0 ? (
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMuted, textAlign: 'center', padding: 24 }}>
            No notifications yet.
          </div>
        ) : (
          notifs.map((n) => (
            <div
              key={n.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (n.idea_id) {
                  localStorage.setItem('roam_active_idea', n.idea_id);
                  navigate(`/ideas/${n.idea_id}`);
                }
              }}
              onKeyDown={(e) => e.key === 'Enter' && n.idea_id && navigate(`/ideas/${n.idea_id}`)}
              style={{
                padding: '13px 14px',
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                borderLeft: `3px solid ${n.read ? 'transparent' : n.type === 'accepted' ? c.greenDot : n.type === 'declined' ? c.pinkDeep : c.loganDeep}`,
                opacity: n.read ? 0.78 : 1,
                cursor: n.idea_id ? 'pointer' : 'default',
              }}
            >
              <div style={{ fontFamily: 'Lora, serif', fontSize: 13, color: c.text, lineHeight: 1.4 }}>{n.text}</div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 6,
                }}
              >
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: 20,
                    background: n.type === 'accepted' ? c.green : n.type === 'declined' ? c.pink : c.lavender,
                    color: c.loganDark,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                  }}
                >
                  {n.type}
                </span>
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted }}>
                  {timeAgo(n.created_at)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
