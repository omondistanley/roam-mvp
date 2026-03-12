import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate, ideaEmoji } from '../theme';
import type { LiveIdea } from '../live/types';

const ACTIVE_STATUSES = ['saved', 'planned'];

function filterActive(ideas: LiveIdea[]): LiveIdea[] {
  return ideas.filter((i) => ACTIVE_STATUSES.includes(i.status));
}

export function HomeScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [ideas, setIdeas] = useState<LiveIdea[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setErr(null);
    try {
      const list = await api.ideas.list();
      setIdeas(filterActive(list || []));
    } catch {
      setErr("couldn't load ideas — tap to retry");
      setIdeas([]);
    }
  }, [api.ideas]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openIdea = (idea: LiveIdea) => {
    localStorage.setItem('roam_active_idea', idea.id);
    navigate(`/ideas/${idea.id}`);
  };

  const heroIdea = ideas && ideas.length > 0 ? ideas[0] : null;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 18px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {err && (
          <button
            type="button"
            onClick={loadData}
            style={{
              padding: 12,
              background: 'rgba(242,184,203,0.2)',
              border: `1px solid ${c.pinkDeep}`,
              borderRadius: 12,
              color: c.text,
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
            }}
          >
            {err}
          </button>
        )}

        {heroIdea && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => openIdea(heroIdea)}
            onKeyDown={(e) => e.key === 'Enter' && openIdea(heroIdea)}
            style={{
              background: `linear-gradient(130deg,${c.lavender},${c.pink})`,
              border: '1px solid rgba(171,161,198,0.28)',
              borderRadius: 20,
              padding: '16px 18px',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 7,
                color: c.loganDeep,
                letterSpacing: 2,
                textTransform: 'uppercase',
                marginBottom: 7,
              }}
            >
              next up · tap to manage
            </div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: c.text, marginBottom: 4 }}>
              {ideaEmoji(heroIdea)} {heroIdea.title}
            </div>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: c.loganDark, marginBottom: 10 }}>
              {heroIdea.confirmed_datetime ? formatDate(heroIdea.confirmed_datetime) : 'tbd'}
            </div>
            <span
              style={{
                display: 'inline-flex',
                padding: '3px 9px',
                borderRadius: 20,
                background: 'rgba(255,255,255,0.65)',
                color: c.loganDark,
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
              }}
            >
              {heroIdea.status}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 7.5,
              color: c.textMuted,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            saved ideas
          </span>
          <button
            type="button"
            onClick={() => navigate('/plans')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: "'DM Mono', monospace",
              fontSize: 7.5,
              color: c.loganDeep,
            }}
          >
            see all →
          </button>
        </div>

        {ideas && ideas.length > 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ideas.slice(1, 6).map((idea) => (
              <div
                key={idea.id}
                role="button"
                tabIndex={0}
                onClick={() => openIdea(idea)}
                onKeyDown={(e) => e.key === 'Enter' && openIdea(idea)}
                style={{
                  background: c.surface,
                  border: '1px solid rgba(171,161,198,0.2)',
                  borderRadius: 16,
                  padding: '14px 16px',
                  cursor: 'pointer',
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 6.5,
                    color: c.textMid,
                    textTransform: 'uppercase',
                  }}
                >
                  {idea.confirmed_datetime
                    ? new Date(idea.confirmed_datetime).toLocaleString('en-US', { month: 'short' }).toUpperCase()
                    : '—'}
                </div>
                <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, color: c.loganDark }}>
                  {idea.confirmed_datetime ? new Date(idea.confirmed_datetime).getDate() : '—'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: 'Lora, serif',
                      fontSize: 14,
                      color: c.text,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ideaEmoji(idea)} {idea.title}
                  </div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 8.5, color: c.textMuted, marginTop: 2 }}>
                    ◷ {idea.confirmed_datetime ? formatDate(idea.confirmed_datetime) : 'tbd'}
                  </div>
                </div>
                <div
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: idea.status === 'planned' ? c.greenDot : c.textMuted,
                  }}
                />
              </div>
            ))}
          </div>
        )}

        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate('/ingest')}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/ingest')}
          style={{
            background: 'rgba(223,221,242,0.3)',
            border: '1px dashed rgba(171,161,198,0.4)',
            borderRadius: 14,
            padding: '12px 14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 20 }}>🎬</span>
          <div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
                color: c.loganDeep,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
              }}
            >
              drop a reel
            </div>
            <div style={{ fontFamily: "'Lora', serif", fontSize: 12, color: c.textMid, fontStyle: 'italic' }}>
              Paste a TikTok or Instagram link to save an idea
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/ideas/new')}
          style={{
            width: '100%',
            padding: 14,
            background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
            color: 'white',
            border: 'none',
            borderRadius: 13,
            fontFamily: "'DM Mono', monospace",
            fontSize: 8,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
            cursor: 'pointer',
          }}
        >
          + new plan
        </button>
      </div>

      <div
        style={{
          padding: '8px 18px 12px',
          borderTop: '1px solid rgba(171,161,198,0.16)',
          background: 'rgba(245,243,250,0.96)',
        }}
      >
        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 7,
            color: c.textMuted,
            letterSpacing: 2,
            textTransform: 'uppercase',
            marginBottom: 6,
          }}
        >
          plan something
        </div>
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate('/ideas/new')}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/ideas/new')}
          style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            background: c.surface,
            border: '1px solid rgba(171,161,198,0.28)',
            borderRadius: 22,
            padding: '8px 10px 8px 16px',
            boxShadow: '0 2px 14px rgba(74,64,112,0.07)',
            cursor: 'pointer',
          }}
        >
          <span
            style={{
              flex: 1,
              fontFamily: "'Lora', serif",
              fontStyle: 'italic',
              fontSize: 12.5,
              color: c.textMuted,
            }}
          >
            What are we doing…
          </span>
          <div
            style={{
              width: 32,
              height: 32,
              background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: 13,
            }}
          >
            ↑
          </div>
        </div>
      </div>
    </div>
  );
}
