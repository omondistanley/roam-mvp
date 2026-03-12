import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import { ideaEmoji, formatDate, themeLight } from '../theme';
import type { LiveIdea, LiveInvite, LiveMLExtraction } from '../live/types';

type DetailTab = 'manage' | 'ai_data' | 'notes';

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

function rsvpStatusLabel(status: string): string {
  if (status === 'accepted') return 'accepted';
  if (status === 'declined') return 'declined';
  return 'pending';
}

function statusDotColor(status: string): string {
  if (status === 'accepted') return themeLight.greenDot;
  if (status === 'declined') return themeLight.pinkDeep;
  return themeLight.textMuted;
}

/** True if the idea's event time (confirmed or first suggested) is in the past. */
function isPastIdea(idea: LiveIdea): boolean {
  const firstSlot = idea.suggested_times?.[0];
  const slotDt = firstSlot && typeof firstSlot === 'object' && 'datetime' in firstSlot ? (firstSlot as { datetime: string }).datetime : null;
  const dt = idea.confirmed_datetime ?? slotDt ?? null;
  if (!dt) return false;
  try {
    return new Date(dt).getTime() < Date.now();
  } catch {
    return false;
  }
}

export function IdeaDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [idea, setIdea] = useState<LiveIdea | null>(null);
  const [invites, setInvites] = useState<LiveInvite[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>('manage');
  const [editingTime, setEditingTime] = useState(false);
  const [timeDraft, setTimeDraft] = useState('');
  const [addingPerson, setAddingPerson] = useState(false);
  const [newPerson, setNewPerson] = useState('');
  const [inviteRole, setInviteRole] = useState<'collaborator' | 'viewer'>('collaborator');
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [commandVal, setCommandVal] = useState('');
  const [commandLoading, setCommandLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const loadIdea = useCallback(async () => {
    if (!id) return;
    try {
      const i = await api.ideas.get(id);
      setIdea(i);
      setNotesDraft(i.notes ?? '');
      setTimeDraft(i.confirmed_datetime ?? '');
    } catch {
      setErr('Plan not found');
    }
  }, [id, api.ideas]);

  const loadInvites = useCallback(async () => {
    if (!id) return;
    try {
      const list = await api.invites.list(id);
      setInvites(list || []);
    } catch {
      setInvites([]);
    }
  }, [id, api.invites]);

  useEffect(() => {
    loadIdea();
    loadInvites();
  }, [loadIdea, loadInvites]);

  useEffect(() => {
    api.users.me().then((u) => setCurrentUserId(u?.id ?? null)).catch(() => setCurrentUserId(null));
  }, [api.users]);

  const handleSaveTime = async () => {
    if (!id || !idea) return;
    setEditingTime(false);
    try {
      await api.ideas.update(id, { confirmed_datetime: timeDraft || undefined });
      await loadIdea();
    } catch {
      setTimeDraft(idea.confirmed_datetime ?? '');
    }
  };

  const handleStatusChange = async (status: 'saved' | 'planned' | 'done') => {
    if (!id) return;
    try {
      await api.ideas.update(id, { status });
      await loadIdea();
    } catch {
      // revert in UI handled by loadIdea failure
    }
  };

  const handleRatingChange = async (rating: number) => {
    if (!id) return;
    try {
      await api.ideas.update(id, { rating });
      await loadIdea();
    } catch {
      //
    }
  };

  const handleCancelPlan = async () => {
    if (!id) return;
    try {
      await api.ideas.update(id, { status: 'cancelled' });
      await loadIdea();
    } catch {
      //
    }
  };

  const handleDeletePlan = async () => {
    if (!id) return;
    if (!window.confirm('Delete this plan permanently? This cannot be undone.')) return;
    try {
      await api.ideas.delete(id);
      navigate('/home');
    } catch {
      //
    }
  };

  const handleAddPerson = async () => {
    const trimmed = newPerson.trim();
    if (!trimmed || !id) return;
    try {
      const identifier = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
      await api.invites.create(id, { identifier, role: inviteRole });
      setNewPerson('');
      setAddingPerson(false);
      await loadInvites();
    } catch {
      //
    }
  };

  const handleRemoveInvite = async (inv: LiveInvite) => {
    if (!id || !inv.id) return;
    try {
      await api.invites.remove(id, inv.id);
      await loadInvites();
    } catch {
      //
    }
  };

  const handleUpdateInviteRole = async (inv: LiveInvite, role: 'collaborator' | 'viewer') => {
    if (!id || !inv.id) return;
    try {
      await api.invites.update(id, inv.id, { role });
      await loadInvites();
    } catch {
      //
    }
  };

  const handleSaveNotes = async () => {
    if (!id) return;
    setSavingNotes(true);
    try {
      await api.ideas.update(id, { notes: notesDraft });
      await loadIdea();
    } catch {
      //
    } finally {
      setSavingNotes(false);
    }
  };

  const sendCommand = async () => {
    const text = commandVal.trim();
    if (!text || !id) return;
    setCommandLoading(true);
    setErr(null);
    try {
      await api.ideas.command(id, text);
      setCommandVal('');
      await loadIdea();
      await loadInvites();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Command failed');
    } finally {
      setCommandLoading(false);
    }
  };

  const joinBaseUrl = typeof window !== 'undefined' ? `${window.location.origin}/join` : '/join';
  const joinLink = idea?.slug ? `${joinBaseUrl}/${idea.slug}` : null;

  const copyJoinLink = () => {
    if (joinLink) {
      navigator.clipboard.writeText(joinLink);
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

  if (!idea) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: c.textMuted, fontFamily: "'DM Mono', monospace" }}>
        loading…
      </div>
    );
  }

  const isOrganizer = (inv: LiveInvite) => inv.role === 'organizer';
  const isYou = (inv: LiveInvite) => !!currentUserId && inv.user_id === currentUserId;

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
          onClick={() => navigate('/home')}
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
          manage event
        </span>
      </div>

      {/* Hero */}
      <div
        style={{
          margin: '10px 18px 0',
          borderRadius: 16,
          background: `linear-gradient(140deg,${c.lavender},${c.pink})`,
          padding: '14px 16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 }}>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, color: c.text }}>
            {ideaEmoji(idea)} {idea.title}
          </div>
          <span
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 7,
              padding: '3px 8px',
              borderRadius: 20,
              background: idea.status === 'done' ? c.green : idea.status === 'cancelled' ? c.pinkDeep : 'rgba(255,255,255,0.65)',
              color: idea.status === 'done' ? c.greenDeep : idea.status === 'cancelled' ? c.text : c.loganDark,
            }}
          >
            {idea.status === 'done' ? 'done' : idea.status === 'cancelled' ? 'cancelled' : idea.status === 'planned' ? 'planned' : 'saved'}
          </span>
        </div>

        {editingTime ? (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
            <input
              value={timeDraft}
              onChange={(e) => setTimeDraft(e.target.value)}
              style={{
                flex: 1,
                background: 'rgba(255,255,255,0.7)',
                border: `1px solid ${c.loganDeep}`,
                borderRadius: 8,
                padding: '6px 10px',
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                color: c.loganDark,
              }}
            />
            <button
              type="button"
              onClick={handleSaveTime}
              style={{
                padding: '6px 10px',
                background: c.loganDark,
                color: 'white',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
              }}
            >
              save
            </button>
            <button
              type="button"
              onClick={() => { setEditingTime(false); setTimeDraft(idea.confirmed_datetime ?? ''); }}
              style={{
                padding: '6px 8px',
                background: 'rgba(255,255,255,0.5)',
                color: c.textMid,
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
              }}
            >
              cancel
            </button>
          </div>
        ) : (
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, cursor: 'pointer' }}
            onClick={() => { setTimeDraft(idea.confirmed_datetime ?? ''); setEditingTime(true); }}
          >
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: c.loganDark }}>
              ◷ {idea.confirmed_datetime ? formatDate(idea.confirmed_datetime) : 'tbd'}
            </span>
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
                color: c.loganDeep,
                background: 'rgba(255,255,255,0.5)',
                padding: '2px 7px',
                borderRadius: 6,
              }}
            >
              edit
            </span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate(`/ideas/${id}/schedule`)}
            style={{
              padding: '6px 10px',
              background: 'rgba(223,221,242,0.5)',
              border: '1px solid rgba(171,161,198,0.3)',
              borderRadius: 8,
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              color: c.loganDark,
              cursor: 'pointer',
            }}
          >
            reschedule
          </button>
          <button
            type="button"
            onClick={() => navigate(`/ideas/${id}/share`)}
            style={{
              padding: '6px 10px',
              background: 'rgba(223,221,242,0.5)',
              border: '1px solid rgba(171,161,198,0.3)',
              borderRadius: 8,
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              color: c.loganDark,
              cursor: 'pointer',
            }}
          >
            share link
          </button>
          {joinLink && (
            <button
              type="button"
              onClick={() => window.open(joinLink, '_blank')}
              style={{
                padding: '6px 10px',
                background: 'rgba(255,255,255,0.5)',
                border: '1px solid rgba(171,161,198,0.3)',
                borderRadius: 8,
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
                color: c.loganDark,
                cursor: 'pointer',
              }}
            >
              invite page
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          margin: '10px 18px 0',
          display: 'flex',
          background: 'rgba(223,221,242,0.4)',
          borderRadius: 12,
          padding: 3,
        }}
      >
        {(['manage', 'ai_data', 'notes'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            style={{
              flex: 1,
              padding: '8px 12px',
              border: 'none',
              borderRadius: 10,
              background: tab === t ? c.surface : 'transparent',
              color: tab === t ? c.loganDark : c.textMuted,
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              letterSpacing: 0.5,
              cursor: 'pointer',
              boxShadow: tab === t ? '0 1px 6px rgba(74,64,112,0.1)' : 'none',
            }}
          >
            {t === 'manage' ? 'manage' : t === 'ai_data' ? 'ai data' : 'notes'}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 18px 16px' }}>
        {tab === 'manage' && (
          <>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              <button
                type="button"
                onClick={() => navigate(`/ideas/${id}/schedule`)}
                style={{
                  padding: '6px 10px',
                  background: 'rgba(223,221,242,0.5)',
                  border: '1px solid rgba(171,161,198,0.3)',
                  borderRadius: 8,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 8,
                  color: c.loganDark,
                  cursor: 'pointer',
                }}
              >
                reschedule
              </button>
              <button
                type="button"
                onClick={() => setAddingPerson((a) => !a)}
                style={{
                  padding: '6px 10px',
                  background: 'rgba(223,221,242,0.5)',
                  border: '1px solid rgba(171,161,198,0.3)',
                  borderRadius: 8,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 8,
                  color: c.loganDark,
                  cursor: 'pointer',
                }}
              >
                + add person
              </button>
              <button
                type="button"
                onClick={() => navigate(`/ideas/${id}/share`)}
                style={{
                  padding: '6px 10px',
                  background: 'rgba(223,221,242,0.5)',
                  border: '1px solid rgba(171,161,198,0.3)',
                  borderRadius: 8,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 8,
                  color: c.loganDark,
                  cursor: 'pointer',
                }}
              >
                share link
              </button>
            </div>

            <div
              style={{
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: '14px 16px',
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 7,
                  color: c.textMuted,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                }}
              >
                attending · {invites.length}
                <button
                  type="button"
                  onClick={() => setAddingPerson((a) => !a)}
                  style={{
                    padding: '4px 10px',
                    background: 'rgba(223,221,242,0.5)',
                    border: '1px solid rgba(171,161,198,0.3)',
                    borderRadius: 8,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 7,
                    color: c.loganDark,
                    cursor: 'pointer',
                  }}
                >
                  {addingPerson ? 'cancel' : '+ add person'}
                </button>
              </div>

              {addingPerson && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <input
                    value={newPerson}
                    onChange={(e) => setNewPerson(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddPerson()}
                    placeholder="@username or email"
                    style={{
                      flex: 1,
                      background: 'rgba(245,243,250,0.9)',
                      border: `1px solid ${c.loganDeep}`,
                      borderRadius: 10,
                      padding: '8px 12px',
                      fontFamily: "'Lora', serif",
                      fontSize: 13,
                      color: c.textMid,
                    }}
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'collaborator' | 'viewer')}
                    style={{
                      padding: '8px 12px',
                      background: c.surface,
                      border: `1px solid rgba(171,161,198,0.3)`,
                      borderRadius: 10,
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 8,
                      color: c.loganDark,
                    }}
                  >
                    <option value="collaborator">collaborator</option>
                    <option value="viewer">viewer</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddPerson}
                    style={{
                      padding: '8px 12px',
                      background: c.loganDark,
                      color: 'white',
                      border: 'none',
                      borderRadius: 10,
                      cursor: 'pointer',
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 8,
                    }}
                  >
                    invite
                  </button>
                </div>
              )}

              {invites.map((inv, i) => (
                <div
                  key={inv.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 0',
                    borderBottom: i < invites.length - 1 ? '1px solid rgba(171,161,198,0.12)' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: statusDotColor(inv.rsvp_status),
                      flexShrink: 0,
                    }}
                  />
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 12,
                    }}
                  >
                    {getInviteInitial(inv)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: 'Lora, serif', fontSize: 13, color: c.text }}>
                      {getInviteDisplayName(inv)}
                      {isYou(inv) && ' (you)'}
                    </div>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, marginTop: 2 }}>
                      {rsvpStatusLabel(inv.rsvp_status)}
                      {inv.task && ` · ${inv.task}`}
                    </div>
                  </div>
                  {!isOrganizer(inv) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <select
                        value={inv.role}
                        onChange={(e) => handleUpdateInviteRole(inv, e.target.value as 'collaborator' | 'viewer')}
                        style={{
                          padding: '3px 6px',
                          background: 'rgba(223,221,242,0.5)',
                          border: '1px solid rgba(171,161,198,0.3)',
                          borderRadius: 7,
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 7,
                          color: c.loganDark,
                          cursor: 'pointer',
                        }}
                      >
                        <option value="collaborator">collab</option>
                        <option value="viewer">viewer</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveInvite(inv)}
                        style={{
                          padding: '4px 9px',
                          background: 'rgba(242,184,203,0.25)',
                          border: '1px solid rgba(242,184,203,0.5)',
                          borderRadius: 8,
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 7,
                          color: c.error,
                          cursor: 'pointer',
                        }}
                      >
                        remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div
              style={{
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: '12px 16px',
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 7,
                  color: c.textMuted,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}
              >
                plan status
              </div>
              <div style={{ display: 'flex', gap: 7 }}>
                {(['saved', 'planned', 'done'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleStatusChange(s)}
                    style={{
                      flex: 1,
                      padding: '8px 4px',
                      borderRadius: 9,
                      border: `1px solid ${idea.status === s ? c.loganDeep : 'rgba(171,161,198,0.3)'}`,
                      background: idea.status === s ? 'rgba(123,111,168,0.1)' : 'transparent',
                      color: idea.status === s ? c.loganDark : c.textMuted,
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 7.5,
                      cursor: 'pointer',
                    }}
                  >
                    {s === 'saved' ? 'saved' : s === 'planned' ? 'planned' : 'done'}
                  </button>
                ))}
              </div>
            </div>

            {!isPastIdea(idea) && idea.status !== 'cancelled' && (
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  marginBottom: 12,
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={handleCancelPlan}
                  style={{
                    padding: '8px 14px',
                    background: 'rgba(242,184,203,0.3)',
                    border: `1px solid ${c.pinkDeep}`,
                    borderRadius: 10,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    color: c.pinkDeep,
                    cursor: 'pointer',
                  }}
                >
                  cancel plan
                </button>
                <button
                  type="button"
                  onClick={handleDeletePlan}
                  style={{
                    padding: '8px 14px',
                    background: 'rgba(192,80,106,0.15)',
                    border: `1px solid ${c.error}`,
                    borderRadius: 10,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    color: c.error,
                    cursor: 'pointer',
                  }}
                >
                  delete plan
                </button>
              </div>
            )}

            {(isPastIdea(idea) || idea.status === 'cancelled') && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <button
                  type="button"
                  onClick={handleDeletePlan}
                  style={{
                    padding: '8px 14px',
                    background: 'rgba(192,80,106,0.15)',
                    border: `1px solid ${c.error}`,
                    borderRadius: 10,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    color: c.error,
                    cursor: 'pointer',
                  }}
                >
                  delete plan
                </button>
              </div>
            )}

            {idea.status === 'done' && (
              <div
                style={{
                  background: c.surface,
                  border: '1px solid rgba(171,161,198,0.2)',
                  borderRadius: 16,
                  padding: '12px 16px',
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 7,
                    color: c.textMuted,
                    letterSpacing: 2,
                    textTransform: 'uppercase',
                    marginBottom: 8,
                  }}
                >
                  how was it?
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleRatingChange(n)}
                      style={{
                        background: 'none',
                        border: 'none',
                        fontSize: 22,
                        cursor: 'pointer',
                        opacity: (idea.rating ?? 0) >= n ? 1 : 0.25,
                      }}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
            )}

            {joinLink && (
              <div
                style={{
                  background: 'rgba(223,221,242,0.3)',
                  border: '1px dashed rgba(171,161,198,0.4)',
                  borderRadius: 12,
                  padding: '10px 14px',
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 7,
                    color: c.textMuted,
                    letterSpacing: 2,
                    textTransform: 'uppercase',
                    marginBottom: 4,
                  }}
                >
                  share link
                </div>
                <div
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 11,
                    color: c.loganDark,
                    wordBreak: 'break-all',
                  }}
                >
                  {joinLink}
                </div>
                <button
                  type="button"
                  onClick={copyJoinLink}
                  style={{
                    marginTop: 6,
                    padding: '6px 12px',
                    background: 'rgba(223,221,242,0.5)',
                    border: '1px solid rgba(171,161,198,0.3)',
                    borderRadius: 8,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    color: c.loganDark,
                    cursor: 'pointer',
                  }}
                >
                  copy link
                </button>
              </div>
            )}
          </>
        )}

        {tab === 'ai_data' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {idea.ai_data ? (
              <>
                <div
                  style={{
                    padding: '9px 12px',
                    background: 'rgba(223,221,242,0.3)',
                    border: '1px dashed rgba(171,161,198,0.4)',
                    borderRadius: 10,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 7.5,
                    color: c.loganDeep,
                    letterSpacing: 1.5,
                    textTransform: 'uppercase',
                  }}
                >
                  AI-suggested · tap edit on idea to override
                </div>
                {[
                  { label: 'activity type', val: (idea.ai_data as LiveMLExtraction).activity_type },
                  { label: 'effort level', val: (idea.ai_data as LiveMLExtraction).effort_level },
                  { label: 'context', val: (idea.ai_data as LiveMLExtraction).context },
                ].filter((f) => f.val).map((f) => (
                  <div
                    key={f.label}
                    style={{
                      background: c.surface,
                      border: '1px solid rgba(171,161,198,0.2)',
                      borderRadius: 16,
                      padding: '10px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 7.5,
                          color: c.textMuted,
                          marginBottom: 2,
                        }}
                      >
                        {f.label}
                      </div>
                      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 9.5, color: c.loganDark }}>
                        {String(f.val)}
                      </div>
                    </div>
                  </div>
                ))}
                {(idea.ai_data as LiveMLExtraction).suggested_tags?.length > 0 && (
                  <div
                    style={{
                      background: c.surface,
                      border: '1px solid rgba(171,161,198,0.2)',
                      borderRadius: 16,
                      padding: '10px 14px',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 7.5,
                        color: c.textMuted,
                        marginBottom: 6,
                      }}
                    >
                      suggested tags
                    </div>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {(idea.ai_data as LiveMLExtraction).suggested_tags.map((tag) => (
                        <span
                          key={tag}
                          style={{
                            padding: '3px 9px',
                            borderRadius: 20,
                            background: 'rgba(223,221,242,0.6)',
                            color: c.loganDark,
                            fontFamily: "'DM Mono', monospace",
                            fontSize: 8,
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 9,
                  color: c.textMuted,
                  textAlign: 'center',
                  padding: 24,
                }}
              >
                No AI data for this plan yet.
              </div>
            )}
          </div>
        )}

        {tab === 'notes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: 14,
              }}
            >
              <div
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 7,
                  color: c.textMuted,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}
              >
                notes
              </div>
              <textarea
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={handleSaveNotes}
                rows={4}
                placeholder="Add thoughts, links, or vibe..."
                style={{
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  fontFamily: "'Lora', serif",
                  fontSize: 13,
                  color: c.textMid,
                  resize: 'vertical',
                  lineHeight: 1.6,
                }}
              />
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                style={{
                  marginTop: 8,
                  padding: '6px 12px',
                  background: c.loganDark,
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 8,
                  cursor: savingNotes ? 'wait' : 'pointer',
                }}
              >
                {savingNotes ? 'saving…' : 'save notes'}
              </button>
            </div>
            {idea.tags && idea.tags.length > 0 && (
              <div
                style={{
                  background: c.surface,
                  border: '1px solid rgba(171,161,198,0.2)',
                  borderRadius: 16,
                  padding: 14,
                }}
              >
                <div
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 7,
                    color: c.textMuted,
                    letterSpacing: 2,
                    textTransform: 'uppercase',
                    marginBottom: 8,
                  }}
                >
                  tags
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {idea.tags.map((t) => (
                    <span
                      key={t}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 20,
                        background: 'rgba(223,221,242,0.6)',
                        color: c.loganDark,
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 8,
                      }}
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {tab === 'manage' && (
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
            manage this plan
          </div>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              background: c.surface,
              border: '1px solid rgba(171,161,198,0.28)',
              borderRadius: 22,
              padding: '8px 10px 8px 16px',
            }}
          >
            <input
              value={commandVal}
              onChange={(e) => setCommandVal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendCommand()}
              placeholder='e.g. "take @sam off" · "change to 8pm" · "cancel"'
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                fontFamily: "'Lora', serif",
                fontSize: 11.5,
                fontStyle: 'italic',
                color: c.textMid,
              }}
            />
            <button
              type="button"
              onClick={sendCommand}
              disabled={commandLoading}
              style={{
                width: 32,
                height: 32,
                background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                borderRadius: '50%',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: commandLoading ? 'wait' : 'pointer',
                color: 'white',
                fontSize: 13,
              }}
            >
              ↑
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
