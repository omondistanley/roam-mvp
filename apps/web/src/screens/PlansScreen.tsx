import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate, ideaEmoji } from '../theme';
import type { LiveIdea } from '../live/types';

type Tab = 'upcoming' | 'past' | 'calendar' | 'map';

function monDay(iso: string | null): { month: string; day: string } {
  if (!iso) return { month: '—', day: '—' };
  try {
    const d = new Date(iso);
    return {
      month: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
      day: String(d.getDate()),
    };
  } catch {
    return { month: '—', day: '—' };
  }
}

export function PlansScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [ideas, setIdeas] = useState<LiveIdea[] | null>(null);
  const [tab, setTab] = useState<Tab>('upcoming');
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const list = await api.ideas.list();
      setIdeas(list || []);
    } catch {
      setErr("Couldn't load plans");
      setIdeas([]);
    }
  }, [api.ideas]);

  useEffect(() => {
    load();
  }, [load]);

  const upcoming = ideas
    ? ideas.filter((i) => i.status !== 'done' && i.status !== 'cancelled')
    : [];
  const past = ideas ? ideas.filter((i) => i.status === 'done') : [];

  const now = new Date();
  const calendarYear = now.getFullYear();
  const calendarMonth = now.getMonth();
  const firstDay = new Date(calendarYear, calendarMonth, 1);
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const startWeekday = firstDay.getDay();
  const markedDays = new Set<number>();
  (ideas || []).forEach((i) => {
    const dt = i.confirmed_datetime || i.created_at;
    if (dt) {
      try {
        const d = new Date(dt);
        if (d.getFullYear() === calendarYear && d.getMonth() === calendarMonth) {
          markedDays.add(d.getDate());
        }
      } catch {
        //
      }
    }
  });
  const dayToIdeaId = new Map<number, string>();
  (ideas || []).forEach((i) => {
    const dt = i.confirmed_datetime || i.created_at;
    if (dt) {
      try {
        const d = new Date(dt);
        if (d.getFullYear() === calendarYear && d.getMonth() === calendarMonth && !dayToIdeaId.has(d.getDate())) {
          dayToIdeaId.set(d.getDate(), i.id);
        }
      } catch {
        //
      }
    }
  });

  const openIdea = (idea: LiveIdea) => {
    localStorage.setItem('roam_active_idea', idea.id);
    navigate(`/ideas/${idea.id}`);
  };

  const isPastIdea = (i: LiveIdea): boolean => {
    const dt = i.confirmed_datetime ?? (i.suggested_times?.[0] && typeof i.suggested_times[0] === 'object' && 'datetime' in i.suggested_times[0] ? (i.suggested_times[0] as { datetime: string }).datetime : null);
    if (!dt) return false;
    try {
      return new Date(dt).getTime() < Date.now();
    } catch {
      return false;
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div
        style={{
          padding: '4px 24px 12px',
          borderBottom: '1px solid rgba(171,161,198,0.15)',
        }}
      >
        <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: c.text }}>
          Plans
        </div>
        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 8,
            color: c.textMuted,
            letterSpacing: 1,
            marginTop: 1,
          }}
        >
          {new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}
        </div>
      </div>

      <div
        style={{
          margin: '0 18px 14px',
          display: 'flex',
          background: 'rgba(223,221,242,0.4)',
          borderRadius: 12,
          padding: 3,
        }}
      >
        {(['upcoming', 'past', 'calendar', 'map'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => (t === 'map' ? navigate('/map') : setTab(t))}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 10,
              border: 'none',
              background: tab === t && t !== 'map' ? c.surface : 'transparent',
              color: tab === t && t !== 'map' ? c.loganDark : c.textMuted,
              boxShadow: tab === t && t !== 'map' ? '0 1px 6px rgba(74,64,112,0.1)' : 'none',
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              letterSpacing: 0.5,
              cursor: 'pointer',
              textTransform: 'capitalize',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 18px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {err && (
          <button
            type="button"
            onClick={load}
            style={{
              padding: 12,
              background: 'rgba(242,184,203,0.2)',
              border: `1px solid ${c.pinkDeep}`,
              borderRadius: 12,
              color: c.text,
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              cursor: 'pointer',
            }}
          >
            {err} — tap to retry
          </button>
        )}

        {ideas !== null && ideas.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              padding: 32,
              fontFamily: "'DM Mono', monospace",
              fontSize: 9,
              color: c.textMuted,
            }}
          >
            <p style={{ fontSize: 32, marginBottom: 12 }}>📋</p>
            <p style={{ marginBottom: 8 }}>No plans yet</p>
            <button
              type="button"
              onClick={() => navigate('/ideas/new')}
              style={{
                padding: '10px 18px',
                borderRadius: 12,
                border: 'none',
                background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                color: 'white',
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
                cursor: 'pointer',
              }}
            >
              + new plan
            </button>
          </div>
        )}

        {tab === 'upcoming' &&
          upcoming.map((idea) => {
            const md = monDay(idea.confirmed_datetime || idea.created_at);
            const who = (idea.invitees || []).slice(0, 3).map((inv) => (inv.identifier || '?')[0].toUpperCase());
            const accent = idea.status === 'planned' ? c.pink : c.lavender;
            return (
              <div
                key={idea.id}
                role="button"
                tabIndex={0}
                onClick={() => openIdea(idea)}
                onKeyDown={(e) => e.key === 'Enter' && openIdea(idea)}
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  background: c.surface,
                  border: '1px solid rgba(171,161,198,0.2)',
                  borderLeft: `3px solid ${idea.status === 'planned' ? c.loganDeep : c.pinkDeep}`,
                  borderRadius: 14,
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 48,
                    borderRadius: 10,
                    background: accent,
                    border: '1px solid rgba(171,161,198,0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 6.5,
                      color: c.textMid,
                      letterSpacing: 1.5,
                      textTransform: 'uppercase',
                    }}
                  >
                    {md.month}
                  </div>
                  <div
                    style={{
                      fontFamily: "'DM Serif Display', serif",
                      fontSize: 20,
                      color: c.loganDark,
                      lineHeight: 1.1,
                    }}
                  >
                    {md.day}
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: "'DM Serif Display', serif",
                      fontSize: 14,
                      color: c.text,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ideaEmoji(idea)} {idea.title}
                  </div>
                  <div
                    style={{
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 8.5,
                      color: c.textMuted,
                      marginTop: 2,
                    }}
                  >
                    ◷{' '}
                    {idea.confirmed_datetime
                      ? formatDate(idea.confirmed_datetime)
                      : idea.suggested_times?.[0]
                        ? formatDate((idea.suggested_times[0] as { datetime: string }).datetime)
                        : 'tbd'}
                  </div>
                  {!isPastIdea(idea) && (
                    <div
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 7,
                        color: c.loganDeep,
                        marginTop: 2,
                      }}
                    >
                      Tap to manage event
                    </div>
                  )}
                  {who.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                      {who.map((l, j) => (
                        <div
                          key={j}
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: "'DM Serif Display', serif",
                            fontSize: 10,
                          }}
                        >
                          {l}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: 20,
                    background: 'rgba(223,221,242,0.6)',
                    color: c.loganDark,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 7.5,
                    flexShrink: 0,
                  }}
                >
                  {idea.status}
                </span>
              </div>
            );
          })}

        {tab === 'past' &&
          past.map((idea) => {
            const md = monDay(idea.confirmed_datetime || idea.created_at);
            const who = (idea.invitees || []).slice(0, 3).map((inv) => (inv.identifier || '?')[0].toUpperCase());
            const rating = idea.rating != null ? '★'.repeat(Math.min(5, Math.round(idea.rating))) + '☆'.repeat(5 - Math.min(5, Math.round(idea.rating))) : null;
            return (
              <div
                key={idea.id}
                role="button"
                tabIndex={0}
                onClick={() => openIdea(idea)}
                onKeyDown={(e) => e.key === 'Enter' && openIdea(idea)}
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  background: c.surface,
                  border: '1px solid rgba(171,161,198,0.2)',
                  borderRadius: 14,
                  cursor: 'pointer',
                  opacity: 0.9,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 48,
                    borderRadius: 10,
                    background: c.lavender,
                    border: '1px solid rgba(171,161,198,0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 6.5,
                      color: c.textMid,
                      letterSpacing: 1.5,
                      textTransform: 'uppercase',
                    }}
                  >
                    {md.month}
                  </div>
                  <div
                    style={{
                      fontFamily: "'DM Serif Display', serif",
                      fontSize: 20,
                      color: c.loganDark,
                      lineHeight: 1.1,
                    }}
                  >
                    {md.day}
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: "'DM Serif Display', serif",
                      fontSize: 14,
                      color: c.text,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {ideaEmoji(idea)} {idea.title}
                  </div>
                  {rating && (
                    <div
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 11,
                        color: c.loganDeep,
                        marginTop: 3,
                      }}
                    >
                      {rating}
                    </div>
                  )}
                  {who.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                      {who.map((l, j) => (
                        <div
                          key={j}
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: "'DM Serif Display', serif",
                            fontSize: 10,
                          }}
                        >
                          {l}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

        {tab === 'calendar' && (
          <div
            style={{
              background: c.surface,
              border: '1px solid rgba(171,161,198,0.2)',
              borderRadius: 16,
              padding: 16,
            }}
          >
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
                color: c.textMuted,
                letterSpacing: 2,
                textTransform: 'uppercase',
                marginBottom: 14,
                textAlign: 'center',
              }}
            >
              {now.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 10 }}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div
                  key={i}
                  style={{
                    textAlign: 'center',
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    color: c.textMuted,
                    paddingBottom: 6,
                  }}
                >
                  {d}
                </div>
              ))}
              {Array.from({ length: startWeekday }, (_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const marked = markedDays.has(day);
                const ideaId = dayToIdeaId.get(day);
                return (
                  <div
                    key={day}
                    role={marked ? 'button' : undefined}
                    tabIndex={marked ? 0 : undefined}
                    onClick={() => {
                      if (marked && ideaId && ideas) {
                        const idea = ideas.find((x) => x.id === ideaId);
                        if (idea) openIdea(idea);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (marked && ideaId && ideas && e.key === 'Enter') {
                        const idea = ideas.find((x) => x.id === ideaId);
                        if (idea) openIdea(idea);
                      }
                    }}
                    style={{
                      aspectRatio: '1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '50%',
                      background: marked ? `linear-gradient(135deg,${c.loganDeep},${c.loganDark})` : 'none',
                      cursor: marked ? 'pointer' : 'default',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 10,
                        color: marked ? 'white' : c.textMid,
                      }}
                    >
                      {day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          padding: '8px 18px 12px',
          borderTop: '1px solid rgba(171,161,198,0.16)',
          background: 'rgba(245,243,250,0.96)',
        }}
      >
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
            Add an idea…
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
