import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate, ideaEmoji } from '../theme';
import type { LiveIdea, LiveInvite, LiveSlot } from '../live/types';

function getInviteDisplayName(inv: LiveInvite): string {
  if (inv.user?.username) return `@${inv.user.username}`;
  if (inv.guest_display_name) return inv.guest_display_name;
  return 'Guest';
}

function getInviteInitial(inv: LiveInvite): string {
  if (inv.user?.username) return inv.user.username[0].toUpperCase();
  if (inv.guest_display_name) return inv.guest_display_name[0].toUpperCase();
  return '?';
}

function statusDotColor(status: string): string {
  if (status === 'accepted') return c.greenDot;
  if (status === 'declined') return c.pinkDeep;
  return c.textMuted;
}

const PREF_OPTIONS = ['any', 'weekday', 'weekend', 'morning', 'afternoon', 'evening'] as const;
const DURATION_OPTIONS = [60, 90, 120, 180];

function apiPref(p: string): 'any' | 'weekend' | 'weekday' {
  if (p === 'weekend') return 'weekend';
  if (p === 'weekday' || p === 'morning' || p === 'afternoon') return 'weekday';
  return 'any';
}

export function ScheduleScreen() {
  const { id: ideaId } = useParams<{ id: string }>();
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [idea, setIdea] = useState<LiveIdea | null>(null);
  const [pref, setPref] = useState<string>('any');
  const [dur, setDur] = useState(120);
  const [loading, setLoading] = useState(false);
  const [slots, setSlots] = useState<LiveSlot[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [booking, setBooking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [invites, setInvites] = useState<LiveInvite[]>([]);

  useEffect(() => {
    if (!ideaId) return;
    api.ideas
      .get(ideaId)
      .then(setIdea)
      .catch(() => setErr('Plan not found'));
  }, [ideaId, api.ideas]);

  useEffect(() => {
    if (!ideaId) return;
    api.invites
      .list(ideaId)
      .then((list) => setInvites(list || []))
      .catch(() => setInvites([]));
  }, [ideaId, api.invites]);

  const findSlots = async () => {
    if (!ideaId) return;
    setLoading(true);
    setSlots([]);
    setPicked(null);
    setErr(null);
    try {
      const res = await api.schedule.getSlots(ideaId, apiPref(pref), dur);
      setSlots(res.slots || []);
    } catch {
      setErr('Could not load slots');
      setSlots([]);
    } finally {
      setLoading(false);
    }
  };

  const lockSlot = async () => {
    if (picked === null || !ideaId || !slots[picked]) return;
    const slot = slots[picked];
    setBooking(true);
    setErr(null);
    try {
      const r = await api.schedule.book(ideaId, slot.datetime, true);
      if (r?.add_to_cal_link) {
        window.open(r.add_to_cal_link, '_blank', 'noopener,noreferrer');
      } else if (slot.calendar_link) {
        window.open(slot.calendar_link, '_blank', 'noopener,noreferrer');
      }
      navigate(`/ideas/${ideaId}/share`);
    } catch {
      setErr('Could not book slot');
    } finally {
      setBooking(false);
    }
  };

  if (err && !idea) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <p style={{ color: c.text }}>{err}</p>
        <button
          type="button"
          onClick={() => navigate('/home')}
          style={{
            marginTop: 12,
            padding: '10px 18px',
            background: c.surface,
            border: `1px solid rgba(171,161,198,0.3)`,
            borderRadius: 12,
            fontFamily: "'DM Mono', monospace",
            fontSize: 8,
            color: c.loganDark,
            cursor: 'pointer',
          }}
        >
          ← home
        </button>
      </div>
    );
  }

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
          onClick={() => navigate(ideaId ? `/ideas/${ideaId}` : '/home')}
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
          schedule
        </span>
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
        <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: c.text, marginBottom: 2 }}>
          Find a time 📅
        </div>
        {idea && (
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 8.5,
              color: c.textMuted,
              letterSpacing: 0.5,
              marginBottom: 4,
            }}
          >
            {ideaEmoji(idea)} {idea.title}
          </div>
        )}

        <div
          style={{
            background: c.surface,
            border: '1px solid rgba(171,161,198,0.25)',
            borderRadius: 14,
            padding: '14px 16px',
          }}
        >
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 7,
              color: c.textMuted,
              letterSpacing: 2,
              textTransform: 'uppercase',
              marginBottom: 10,
            }}
          >
            Preferences
          </div>
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 8, color: c.textMuted, marginBottom: 6 }}>
              Time of day
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {PREF_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPref(p)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 20,
                    border: `1px solid ${pref === p ? c.loganDeep : 'rgba(171,161,198,0.3)'}`,
                    background: pref === p ? 'rgba(123,111,168,0.12)' : 'transparent',
                    color: pref === p ? c.loganDark : c.textMuted,
                    cursor: 'pointer',
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    letterSpacing: 0.5,
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 8, color: c.textMuted, marginBottom: 6 }}>
              Duration (min)
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              {DURATION_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDur(d)}
                  style={{
                    flex: 1,
                    padding: '5px 0',
                    borderRadius: 8,
                    border: `1px solid ${dur === d ? c.loganDeep : 'rgba(171,161,198,0.3)'}`,
                    background: dur === d ? 'rgba(123,111,168,0.12)' : 'transparent',
                    color: dur === d ? c.loganDark : c.textMuted,
                    cursor: 'pointer',
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                  }}
                >
                  {d}m
                </button>
              ))}
            </div>
          </div>
        </div>

        {invites.length > 0 && (
          <div
            style={{
              background: c.surface,
              border: '1px solid rgba(171,161,198,0.25)',
              borderRadius: 14,
              padding: '14px 16px',
            }}
          >
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 7,
                color: c.textMuted,
                letterSpacing: 2,
                textTransform: 'uppercase',
                marginBottom: 10,
              }}
            >
              Friends
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {invites.filter((inv) => inv.role !== 'organizer').map((inv) => (
                <div
                  key={inv.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(223,221,242,0.35)',
                    border: '1px solid rgba(171,161,198,0.3)',
                    borderRadius: 20,
                    padding: '5px 10px',
                  }}
                >
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 9,
                    }}
                  >
                    {getInviteInitial(inv)}
                  </div>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 8.5, color: c.loganDark }}>
                    {getInviteDisplayName(inv)}
                  </span>
                  <div
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      background: statusDotColor(inv.rsvp_status),
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={findSlots}
          disabled={loading}
          style={{
            width: '100%',
            padding: 12,
            borderRadius: 12,
            border: 'none',
            background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
            color: 'white',
            fontFamily: "'DM Mono', monospace",
            fontSize: 9,
            letterSpacing: 1,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          {loading ? '◌ Finding slots…' : '◌ Find free slots →'}
        </button>

        {err && (
          <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: c.error }}>{err}</p>
        )}

        {slots.length > 0 && (
          <>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 7.5,
                color: c.textMuted,
                letterSpacing: 2,
                textTransform: 'uppercase',
              }}
            >
              Top slots — next 7 days
            </div>
            {slots.map((s, i) => (
              <div
                key={i}
                role="button"
                tabIndex={0}
                onClick={() => setPicked(i)}
                onKeyDown={(e) => e.key === 'Enter' && setPicked(i)}
                style={{
                  background: picked === i
                    ? `linear-gradient(140deg, rgba(223,221,242,0.8), rgba(250,220,228,0.5))`
                    : c.surface,
                  border: `1px solid ${picked === i ? c.loganDeep : 'rgba(171,161,198,0.2)'}`,
                  borderRadius: 14,
                  padding: '13px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ fontSize: 22, flexShrink: 0 }}>{s.icon || '📅'}</div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontFamily: "'DM Serif Display', serif",
                      fontSize: 14,
                      color: c.text,
                    }}
                  >
                    {new Date(s.datetime).toLocaleDateString('en-US', { weekday: 'long' })}{' '}
                    {new Date(s.datetime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                  <div
                    style={{
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 9,
                      color: c.textMid,
                      marginTop: 2,
                    }}
                  >
                    ◷ {new Date(s.datetime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </div>
                  {s.note && (
                    <div
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 8,
                        color: c.greenDot,
                        marginTop: 3,
                      }}
                    >
                      {s.note}
                    </div>
                  )}
                </div>
                <div
                  style={{
                    background: picked === i ? c.loganDark : 'rgba(223,221,242,0.6)',
                    borderRadius: 8,
                    padding: '4px 8px',
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 9,
                      color: picked === i ? 'white' : c.loganDark,
                      fontWeight: 500,
                    }}
                  >
                    {Math.round(s.score)}
                  </span>
                </div>
              </div>
            ))}
            {picked !== null && (
              <button
                type="button"
                onClick={lockSlot}
                disabled={booking}
                style={{
                  width: '100%',
                  padding: 12,
                  borderRadius: 12,
                  border: 'none',
                  background: c.greenDeep,
                  color: 'white',
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 9,
                  cursor: booking ? 'wait' : 'pointer',
                }}
              >
                {booking
                  ? '◌ Booking…'
                  : `Lock in ${new Date(slots[picked].datetime).toLocaleDateString('en-US', { weekday: 'long' })} ${new Date(slots[picked].datetime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} →`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
