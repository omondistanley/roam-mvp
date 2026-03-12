import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate, ideaEmoji } from '../theme';
import type { LiveIdea } from '../live/types';
import type { LiveInvite } from '../live/types';

function getInviteDisplayName(inv: LiveInvite): string {
  if (inv.user?.username) return `@${inv.user.username}`;
  if (inv.guest_display_name) return `Guest: ${inv.guest_display_name}`;
  return 'Guest';
}

function getInviteInitial(inv: LiveInvite): string {
  if (inv.user?.username) return inv.user.username[0].toUpperCase();
  if (inv.guest_display_name) return inv.guest_display_name[0].toUpperCase();
  return '?';
}

function statusColor(status: string): string {
  if (status === 'accepted') return c.greenDot;
  if (status === 'declined') return c.pinkDeep;
  return c.textMuted;
}

export function ShareScreen() {
  const { id: ideaId } = useParams<{ id: string }>();
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [idea, setIdea] = useState<LiveIdea | null>(null);
  const [invites, setInvites] = useState<LiveInvite[]>([]);
  const [input, setInput] = useState('');
  const [role, setRole] = useState<'collaborator' | 'viewer'>('collaborator');
  const [sending, setSending] = useState(false);
  const [commandVal, setCommandVal] = useState('');
  const [commandLoading, setCommandLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadIdea = useCallback(async () => {
    if (!ideaId) return;
    try {
      const i = await api.ideas.get(ideaId);
      setIdea(i);
    } catch {
      setErr('Plan not found');
    }
  }, [ideaId, api.ideas]);

  const loadInvites = useCallback(async () => {
    if (!ideaId) return;
    try {
      const list = await api.invites.list(ideaId);
      setInvites(list || []);
    } catch {
      setInvites([]);
    }
  }, [ideaId, api.invites]);

  useEffect(() => {
    loadIdea();
    loadInvites();
  }, [loadIdea, loadInvites]);

  const sendInvite = async () => {
    const trimmed = input.trim();
    if (!trimmed || !ideaId) return;
    setSending(true);
    setErr(null);
    try {
      const identifier = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
      await api.invites.create(ideaId, { identifier, role });
      setInput('');
      await loadInvites();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send invite');
    } finally {
      setSending(false);
    }
  };

  const removeInvite = async (inv: LiveInvite) => {
    if (!ideaId || !inv.id) return;
    setErr(null);
    try {
      await api.invites.remove(ideaId, inv.id);
      await loadInvites();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not remove');
    }
  };

  const sendCommand = async () => {
    const text = commandVal.trim();
    if (!text || !ideaId) return;
    setCommandLoading(true);
    setErr(null);
    try {
      await api.ideas.command(ideaId, text);
      setCommandVal('');
      await loadIdea();
      await loadInvites();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Command failed');
    } finally {
      setCommandLoading(false);
    }
  };

  const joinBaseUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/join`
    : '/join';
  const joinLink = idea?.slug ? `${joinBaseUrl}/${idea.slug}` : null;

  if (err && !idea && !ideaId) {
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
          share & invite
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
        {/* Plan header */}
        {idea && (
          <div
            style={{
              borderRadius: 16,
              background: `linear-gradient(140deg,${c.lavender},${c.pink})`,
              padding: '14px 16px',
              border: '1px solid rgba(171,161,198,0.2)',
            }}
          >
            <div
              style={{
                fontFamily: "'DM Serif Display', serif",
                fontSize: 20,
                color: c.text,
                marginBottom: 3,
              }}
            >
              {ideaEmoji(idea)} {idea.title}
            </div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 9.5,
                color: c.loganDark,
              }}
            >
              {idea.confirmed_datetime ? formatDate(idea.confirmed_datetime) : 'Date tbd'}
            </div>
          </div>
        )}

        {/* Attending / invitees */}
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
              marginBottom: 12,
            }}
          >
            Attending
          </div>
          {invites.map((inv) => (
            <div
              key={inv.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 0',
                borderBottom: '1px solid rgba(171,161,198,0.12)',
              }}
            >
              <div
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: statusColor(inv.rsvp_status),
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: "'DM Serif Display', serif",
                  fontSize: 12,
                }}
              >
                {getInviteInitial(inv)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 13, color: c.text }}>
                  {getInviteDisplayName(inv)}
                </div>
                <div
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    color: c.textMuted,
                    marginTop: 1,
                  }}
                >
                  {inv.rsvp_status}
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeInvite(inv)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 8,
                  border: `1px solid ${c.pinkDeep}`,
                  background: 'transparent',
                  color: c.pinkDeep,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 7.5,
                  cursor: 'pointer',
                }}
              >
                remove
              </button>
            </div>
          ))}
        </div>

        {/* Invite by username */}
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
            Invite by username or email
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendInvite()}
              placeholder="@username or email"
              style={{
                flex: 1,
                background: 'rgba(245,243,250,0.8)',
                border: '1px solid rgba(171,161,198,0.25)',
                borderRadius: 10,
                padding: '9px 14px',
                fontFamily: "'Lora', serif",
                fontStyle: 'italic',
                fontSize: 13,
                color: c.textMid,
                outline: 'none',
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            {(['collaborator', 'viewer'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                style={{
                  flex: 1,
                  padding: 7,
                  borderRadius: 9,
                  border: `1px solid ${role === r ? c.loganDeep : 'rgba(171,161,198,0.3)'}`,
                  background: role === r ? 'rgba(123,111,168,0.12)' : 'transparent',
                  color: role === r ? c.loganDark : c.textMuted,
                  cursor: 'pointer',
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 8,
                  letterSpacing: 0.5,
                }}
              >
                {r === 'collaborator' ? '✎ collaborator' : '◎ viewer'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={sendInvite}
            disabled={sending || !input.trim()}
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 12,
              border: 'none',
              background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
              color: 'white',
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              letterSpacing: 1,
              cursor: sending ? 'wait' : 'pointer',
            }}
          >
            {sending ? 'Sending…' : 'Send invite →'}
          </button>
        </div>

        {/* Share link */}
        {joinLink && (
          <div
            style={{
              background: 'rgba(223,221,242,0.3)',
              border: '1px dashed rgba(171,161,198,0.4)',
              borderRadius: 14,
              padding: '12px 14px',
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
              Share link · anyone can RSVP in browser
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
              onClick={() => {
                navigator.clipboard?.writeText(joinLink);
              }}
              style={{
                marginTop: 8,
                padding: '6px 12px',
                borderRadius: 8,
                border: `1px solid ${c.loganDeep}`,
                background: 'transparent',
                color: c.loganDeep,
                fontFamily: "'DM Mono', monospace",
                fontSize: 7.5,
                cursor: 'pointer',
              }}
            >
              Copy link
            </button>
          </div>
        )}

        {err && (
          <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: c.error }}>{err}</p>
        )}

        {/* Command bar */}
        <div
          style={{
            padding: '8px 0',
            borderTop: '1px solid rgba(171,161,198,0.16)',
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
            ◌ Manage this plan (e.g. “remove @sam”)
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
              placeholder='"remove @alex" or "change to 8pm"'
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                fontFamily: "'Lora', serif",
                fontStyle: 'italic',
                fontSize: 12,
                color: c.textMid,
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={sendCommand}
              disabled={commandLoading || !commandVal.trim()}
              style={{
                width: 32,
                height: 32,
                background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: commandLoading ? 'wait' : 'pointer',
                border: 'none',
                color: 'white',
                fontSize: 13,
              }}
            >
              ↑
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
