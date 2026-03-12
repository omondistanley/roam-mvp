import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import type { LiveUser, LiveIdea } from '../live/types';

type FriendRow = { id: string; name: string; plansCount: number };

export function ProfileScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [user, setUser] = useState<LiveUser | null>(null);
  const [stats, setStats] = useState<{ ideas_count: number; plans_count: number } | null>(null);
  const [doneIdeas, setDoneIdeas] = useState<Array<{ id: string; title: string; status: string }>>([]);
  const [ideas, setIdeas] = useState<LiveIdea[]>([]);
  const [friends, setFriends] = useState<FriendRow[]>([]);
  const [interestsDraft, setInterestsDraft] = useState<string[]>([]);
  const [editingInterests, setEditingInterests] = useState(false);
  const [newInterest, setNewInterest] = useState('');

  useEffect(() => {
    api.users.me().then((u) => {
      setUser(u);
      setInterestsDraft(u?.interests ?? []);
    }).catch(() => setUser(null));
    api.users.stats().then(setStats).catch(() => setStats(null));
    api.ideas.list('done').then((list) => {
      setDoneIdeas((list || []).slice(0, 10).map((i) => ({ id: i.id, title: i.title, status: i.status })));
    }).catch(() => setDoneIdeas([]));
    api.ideas.list().then((list) => setIdeas(list || [])).catch(() => setIdeas([]));
  }, [api.users, api.ideas]);

  useEffect(() => {
    const myId = user?.id;
    if (!myId) return;
    const countByUser = new Map<string, { name: string; count: number }>();
    ideas.forEach((idea) => {
      const shares = idea.shares || [];
      shares.forEach((s) => {
        if (s.user_id && s.user_id !== myId && s.role !== 'organizer') {
          const name = s.user?.display_name || s.user?.username || s.guest_display_name || 'Someone';
          const cur = countByUser.get(s.user_id);
          if (cur) {
            cur.count += 1;
          } else {
            countByUser.set(s.user_id, { name, count: 1 });
          }
        }
      });
    });
    setFriends(
      Array.from(countByUser.entries()).map(([id, { name, count }]) => ({
        id,
        name,
        plansCount: count,
      })),
    );
  }, [user?.id, ideas]);

  const addInterest = () => {
    const t = newInterest.trim().toLowerCase();
    if (!t || interestsDraft.includes(t)) return;
    const next = [...interestsDraft, t];
    setInterestsDraft(next);
    setNewInterest('');
    api.users.update({ interests: next }).then((u) => setUser(u)).catch(() => setInterestsDraft(interestsDraft));
  };

  const removeInterest = (idx: number) => {
    const next = interestsDraft.filter((_, i) => i !== idx);
    setInterestsDraft(next);
    api.users.update({ interests: next }).then((u) => setUser(u)).catch(() => setInterestsDraft(interestsDraft));
  };

  const displayName = user?.display_name || user?.username || 'Roamer';
  const initial = (displayName || 'A')[0].toUpperCase();
  const username = user?.username ? `@${user.username}` : '@me';

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '18px 18px 24px' }}>
      <div
        style={{
          margin: '4px 0 0',
          borderRadius: 20,
          background: `linear-gradient(140deg,${c.lavender},${c.pink})`,
          padding: '22px 20px 20px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
              border: '3px solid white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              color: 'white',
              fontFamily: "'DM Serif Display', serif",
            }}
          >
            {initial}
          </div>
          <div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, color: c.text }}>{displayName}</div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
                color: c.loganDeep,
                letterSpacing: 1,
                marginTop: 2,
              }}
            >
              {username}
              {user?.city ? ` · ${user.city}` : ''}
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                {interestsDraft.map((tag, i) => (
                  <span
                    key={tag}
                    style={{
                      padding: '3px 9px',
                      borderRadius: 20,
                      background: 'rgba(255,255,255,0.65)',
                      color: c.loganDark,
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 7.5,
                    }}
                  >
                    {tag}
                    {editingInterests && (
                      <button
                        type="button"
                        onClick={() => removeInterest(i)}
                        style={{
                          marginLeft: 4,
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 0,
                          fontSize: 10,
                          color: c.textMuted,
                        }}
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
                {editingInterests && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      value={newInterest}
                      onChange={(e) => setNewInterest(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addInterest()}
                      placeholder="+ add"
                      style={{
                        width: 64,
                        padding: '2px 6px',
                        borderRadius: 10,
                        border: '1px solid rgba(171,161,198,0.4)',
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 7,
                        color: c.loganDark,
                      }}
                    />
                    <button
                      type="button"
                      onClick={addInterest}
                      style={{
                        padding: '2px 6px',
                        background: c.loganDark,
                        color: 'white',
                        border: 'none',
                        borderRadius: 6,
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 7,
                        cursor: 'pointer',
                      }}
                    >
                      Add
                    </button>
                  </span>
                )}
                {!editingInterests && (
                  <button
                    type="button"
                    onClick={() => setEditingInterests(true)}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 20,
                      border: '1px dashed rgba(171,161,198,0.4)',
                      background: 'transparent',
                      color: c.textMuted,
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 7,
                      cursor: 'pointer',
                    }}
                  >
                    + add
                  </button>
                )}
                {editingInterests && (
                  <button
                    type="button"
                    onClick={() => setEditingInterests(false)}
                    style={{
                      padding: '3px 8px',
                      background: 'rgba(255,255,255,0.6)',
                      border: 'none',
                      borderRadius: 6,
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 7,
                      color: c.loganDark,
                      cursor: 'pointer',
                    }}
                  >
                    Done
                  </button>
                )}
              </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
        <div
              style={{
                flex: 1,
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: '12px 10px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 24, color: c.loganDark }}>{stats?.ideas_count ?? '—'}</div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 1, textTransform: 'uppercase', marginTop: 3 }}>ideas saved</div>
            </div>
            <div
              style={{
                flex: 1,
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: '12px 10px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 24, color: c.loganDark }}>{stats?.plans_count ?? '—'}</div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 1, textTransform: 'uppercase', marginTop: 3 }}>plans made</div>
            </div>
            <div
              style={{
                flex: 1,
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: '12px 10px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 24, color: c.loganDark }}>{friends?.length ?? 0}</div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 1, textTransform: 'uppercase', marginTop: 3 }}>friends</div>
            </div>
      </div>

      {friends.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 2, textTransform: 'uppercase' }}>Friends</span>
          </div>
          <div style={{ background: c.surface, border: '1px solid rgba(171,161,198,0.2)', borderRadius: 16, padding: '4px 14px' }}>
            {friends.map((f, i) => (
              <div
                key={f.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 0',
                  borderBottom: i < friends.length - 1 ? '1px solid rgba(171,161,198,0.12)' : 'none',
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: "'DM Serif Display', serif",
                    fontSize: 14,
                  }}
                >
                  {f.name[0].toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'Lora, serif', fontSize: 14, color: c.text }}>{f.name}</div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 8, color: c.textMuted, marginTop: 1 }}>{f.plansCount} plans together</div>
                </div>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: c.greenDot }} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10 }}>Connected</div>
        <div style={{ background: c.surface, border: '1px solid rgba(171,161,198,0.2)', borderRadius: 16, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13 }}>📅</span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMid }}>Google Calendar</span>
            </div>
            <span style={{ padding: '3px 8px', borderRadius: 20, background: c.lavender, color: c.loganDark, fontFamily: "'DM Mono', monospace", fontSize: 7.5 }}>Not connected</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13 }}>🔑</span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMid }}>Auth</span>
            </div>
            <span style={{ padding: '3px 8px', borderRadius: 20, background: c.green, color: c.greenDeep, fontFamily: "'DM Mono', monospace", fontSize: 7.5 }}>Active</span>
          </div>
        </div>
      </div>

      {doneIdeas.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>Past plans</div>
          {doneIdeas.map((idea) => (
            <div
              key={idea.id}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/ideas/${idea.id}`)}
              onKeyDown={(e) => e.key === 'Enter' && navigate(`/ideas/${idea.id}`)}
              style={{
                padding: '10px 14px',
                background: c.surface,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 12,
                marginBottom: 6,
                cursor: 'pointer',
                fontFamily: 'Lora, serif',
                fontSize: 13,
                color: c.text,
              }}
            >
              {idea.title}
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 8, color: c.textMuted, marginLeft: 8 }}>{idea.status}</span>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate('/home')}
        style={{
          marginTop: 16,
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
        ← back to home
      </button>
    </div>
  );
}
