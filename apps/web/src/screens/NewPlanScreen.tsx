import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import { formatDate, ideaEmoji } from '../theme';
import type { LiveIdea } from '../live/types';

const EXAMPLES = [
  'Coffee with Jordan this Saturday 10am',
  'Museum visit 3/20 with @riley — @riley books tickets',
  'Rooftop cocktails Friday evening 🌅',
];

type ChatMessage = { role: 'user' | 'bot'; text: string };

export function NewPlanScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [inputVal, setInputVal] = useState('');
  const [phase, setPhase] = useState<'input' | 'parsing' | 'result'>('input');
  const [createdIdea, setCreatedIdea] = useState<LiveIdea | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatLog, setChatLog] = useState<ChatMessage[]>([{ role: 'bot', text: 'What are we doing?' }]);
  const [sayMoreVal, setSayMoreVal] = useState('');

  const send = async (text?: string) => {
    const t = text ?? inputVal;
    if (!t.trim()) return;
    setChatLog((prev) => [...prev, { role: 'user', text: t }, { role: 'bot', text: 'Got it, parsing…' }]);
    setPhase('parsing');
    setError(null);
    setInputVal('');
    try {
      const idea = await api.ideas.create({ raw_text: t.trim() });
      setCreatedIdea(idea);
      setPhase('result');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
      setPhase('input');
    }
  };

  const sendSayMore = async () => {
    const text = sayMoreVal.trim();
    if (!text || !createdIdea?.id) return;
    try {
      const res = await api.ideas.command(createdIdea.id, text);
      if (res?.updated_idea) setCreatedIdea(res.updated_idea);
      setSayMoreVal('');
    } catch {
      //
    }
  };

  const goToDetail = () => {
    if (createdIdea?.id) {
      localStorage.setItem('roam_active_idea', createdIdea.id);
      navigate(`/ideas/${createdIdea.id}`);
    }
  };

  const goBack = () => navigate('/home');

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
          onClick={goBack}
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
          new plan
        </span>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 18px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {chatLog.map((m, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div
              style={{
                background:
                  m.role === 'user'
                    ? `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`
                    : c.surface,
                color: m.role === 'user' ? 'white' : c.textMid,
                border: m.role === 'bot' ? '1px solid rgba(171,161,198,0.25)' : 'none',
                borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '4px 14px 14px 14px',
                padding: '10px 14px',
                fontFamily: m.role === 'user' ? "'Lora', serif" : "'DM Mono', monospace",
                fontStyle: m.role === 'user' ? 'italic' : 'normal',
                fontSize: m.role === 'user' ? 13 : 11,
                lineHeight: 1.6,
                maxWidth: '82%',
              }}
            >
              {m.text}
            </div>
          </div>
        ))}

        {phase === 'input' && (
          <>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 7.5,
                color: c.textMuted,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              try an example
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => send(ex)}
                  style={{
                    background: 'rgba(223,221,242,0.35)',
                    border: '1px solid rgba(171,161,198,0.25)',
                    borderRadius: 10,
                    padding: '8px 12px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: "'Lora', serif",
                    fontStyle: 'italic',
                    fontSize: 12,
                    color: c.textMid,
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
            {error && (
              <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: c.error }}>
                {error}
              </p>
            )}
          </>
        )}

        {phase === 'parsing' && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-start',
              alignItems: 'center',
              gap: 8,
              background: c.surface,
              border: '1px solid rgba(171,161,198,0.25)',
              borderRadius: '4px 14px 14px 14px',
              padding: '10px 16px',
            }}
          >
            <span
              style={{
                color: c.loganDeep,
                fontSize: 14,
                display: 'inline-block',
                animation: 'spin 1s linear infinite',
              }}
            >
              ◌
            </span>
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: c.textMuted }}>
              Parsing…
            </span>
          </div>
        )}

        {phase === 'result' && createdIdea && (
          <div
            style={{
              padding: 16,
              background: `linear-gradient(145deg, rgba(223,221,242,0.6), rgba(250,220,228,0.35))`,
              borderRadius: 16,
              border: '1px solid rgba(171,161,198,0.2)',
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
              ◈ {createdIdea.ai_enriched ? '✦ AI enriched' : 'parsed'}
            </div>
            <div
              style={{
                fontFamily: "'DM Serif Display', serif",
                fontSize: 20,
                color: c.text,
                marginBottom: 12,
              }}
            >
              {ideaEmoji(createdIdea)} {createdIdea.title}
            </div>
            {[
              ['when', createdIdea.confirmed_datetime ? formatDate(createdIdea.confirmed_datetime) : (createdIdea.suggested_times?.[0] ? formatDate(createdIdea.suggested_times[0].datetime) : 'tbd')],
              ['with', (createdIdea.invitees || []).map((i) => i.identifier).join(' ') || '—'],
              ['location', createdIdea.location_name || '—'],
              ['status', createdIdea.status],
            ].map(([k, v]) => (
              <div
                key={String(k)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 0',
                  borderBottom: '1px solid rgba(171,161,198,0.12)',
                }}
              >
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMuted, letterSpacing: 1 }}>
                  {k}
                </span>
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9.5, color: c.loganDark }}>{String(v)}</span>
              </div>
            ))}
            {createdIdea.ai_data && (
              <>
                {createdIdea.ai_data.activity_type && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid rgba(171,161,198,0.12)' }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMuted, letterSpacing: 1 }}>category</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9.5, color: c.loganDark }}>{createdIdea.ai_data.activity_type}</span>
                  </div>
                )}
                {createdIdea.ai_data.effort_level && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid rgba(171,161,198,0.12)' }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMuted, letterSpacing: 1 }}>effort</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9.5, color: c.loganDark }}>{createdIdea.ai_data.effort_level}</span>
                  </div>
                )}
                {createdIdea.ai_data.context && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid rgba(171,161,198,0.12)' }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: c.textMuted, letterSpacing: 1 }}>context</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9.5, color: c.loganDark }}>{createdIdea.ai_data.context}</span>
                  </div>
                )}
              </>
            )}
            {createdIdea.tags?.length > 0 && (
              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  gap: 4,
                  flexWrap: 'wrap',
                }}
              >
                {createdIdea.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 20,
                      background: 'rgba(223,221,242,0.7)',
                      color: c.loganDark,
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 8,
                    }}
                  >
                    {tag.startsWith('#') ? tag : `#${tag}`}
                  </span>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                onClick={goToDetail}
                style={{
                  flex: 1,
                  padding: '11px 0',
                  borderRadius: 12,
                  border: 'none',
                  background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                  color: 'white',
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 9,
                  letterSpacing: 1,
                  cursor: 'pointer',
                }}
              >
                save & invite →
              </button>
              <button
                type="button"
                onClick={goToDetail}
                style={{
                  padding: '11px 16px',
                  borderRadius: 12,
                  border: '1px solid rgba(171,161,198,0.35)',
                  background: 'none',
                  color: c.textMid,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 9,
                  cursor: 'pointer',
                }}
              >
                edit
              </button>
            </div>
          </div>
        )}
      </div>

      {phase === 'input' && (
        <div
          style={{
            padding: '8px 18px 12px',
            borderTop: '1px solid rgba(171,161,198,0.16)',
            background: 'rgba(245,243,250,0.96)',
          }}
        >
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
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="e.g. Ramen with Sam this Saturday 7pm"
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                fontFamily: "'Lora', serif",
                fontStyle: 'italic',
                fontSize: 12.5,
                color: c.textMid,
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={() => send()}
              style={{
                width: 32,
                height: 32,
                background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                border: 'none',
                color: 'white',
                fontSize: 13,
              }}
            >
              ↑
            </button>
          </div>
        </div>
      )}

      {phase === 'result' && (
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
            say more or edit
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
              value={sayMoreVal}
              onChange={(e) => setSayMoreVal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendSayMore()}
              placeholder="e.g. change time to 8pm"
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                fontFamily: "'Lora', serif",
                fontStyle: 'italic',
                fontSize: 12.5,
                color: c.textMid,
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={sendSayMore}
              style={{
                width: 32,
                height: 32,
                background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                border: 'none',
                color: 'white',
                fontSize: 13,
              }}
            >
              ↑
            </button>
          </div>
          <button
            type="button"
            onClick={() => { setPhase('input'); setCreatedIdea(null); setChatLog([{ role: 'bot', text: 'What are we doing?' }]); }}
            style={{
              marginTop: 8,
              padding: '8px 14px',
              background: 'none',
              border: 'none',
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              color: c.textMuted,
              cursor: 'pointer',
            }}
          >
            + add another plan
          </button>
        </div>
      )}
    </div>
  );
}
