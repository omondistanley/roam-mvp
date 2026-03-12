import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import type { LiveIdea } from '../live/types';

/** Build URL to open in device maps app (Google Maps on most devices). */
function openInMapsUrl(lat: number, lng: number, label?: string): string {
  const q = label ? `${encodeURIComponent(label)}@${lat},${lng}` : `${lat},${lng}`;
  return `https://www.google.com/maps?q=${q}`;
}

export function MapScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [ideas, setIdeas] = useState<LiveIdea[]>([]);

  const load = useCallback(async () => {
    try {
      const list = await api.ideas.list();
      const withLocation = (list || []).filter((i) => i.lat != null && i.lng != null);
      setIdeas(withLocation);
    } catch {
      setIdeas([]);
    }
  }, [api.ideas]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div
        style={{
          padding: '10px 18px 14px',
          borderBottom: '1px solid rgba(171,161,198,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <button
          type="button"
          onClick={() => navigate('/plans')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            color: c.textMuted,
          }}
        >
          ← back
        </button>
        <span
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 8,
            color: c.textMuted,
            letterSpacing: 2,
            textTransform: 'uppercase',
          }}
        >
          map
        </span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '18px' }}>
        {ideas.length === 0 ? (
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMuted, textAlign: 'center', padding: 24 }}>
            No plans with locations yet.
          </div>
        ) : (
          ideas.map((idea) => (
            <div
              key={idea.id}
              style={{
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: '14px 16px',
                marginBottom: 10,
              }}
            >
              <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 16, color: c.text, marginBottom: 4 }}>
                {idea.title}
              </div>
              {idea.location_name && (
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 8, color: c.textMuted, marginBottom: 8 }}>
                  {idea.location_name}
                </div>
              )}
              <a
                href={openInMapsUrl(idea.lat!, idea.lng!, idea.location_name || idea.title)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-block',
                  padding: '8px 14px',
                  background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                  color: 'white',
                  borderRadius: 10,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 8,
                  letterSpacing: 1,
                  textDecoration: 'none',
                }}
              >
                Open in Maps
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
