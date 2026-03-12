import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';

const steps = [
  { field: 'name' as const, q: "what's your name?", hint: 'how friends will see you', ph: 'e.g. Arleen', emoji: '👋' },
  { field: 'username' as const, q: 'pick a username', hint: 'friends use this to share plans with you', ph: 'e.g. @arleen', emoji: '✦' },
  { field: 'partner' as const, q: 'default collaborator?', hint: "optional — they'll auto-see new ideas", ph: 'e.g. @tyler', emoji: '◈' },
];

export function OnboardScreen() {
  const { theme: c } = useTheme();
  const api = useRoamApi();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [vals, setVals] = useState({ name: '', username: '', partner: '' });
  const [saving, setSaving] = useState(false);
  const curr = steps[step];

  const finish = async () => {
    setSaving(true);
    try {
      const uname = vals.username.replace(/^@/, '');
      await api.users.update({ display_name: vals.name, username: uname, is_onboarded: true });
      if (vals.partner) {
        api.auth.setDefaultCollaborator(vals.partner.replace(/^@/, ''));
      }
      navigate('/home');
    } catch {
      navigate('/home');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        padding: '0 24px 16px',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div style={{ display: 'flex', gap: 5, margin: '8px 0 24px' }}>
        {steps.map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 2,
              borderRadius: 1,
              background: i <= step ? c.loganDeep : 'rgba(171,161,198,0.3)',
            }}
          />
        ))}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 28, marginBottom: 12 }}>{curr.emoji}</div>
        <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 28, color: c.text, marginBottom: 4 }}>
          {curr.q}
        </div>
        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 8,
            color: c.textMuted,
            letterSpacing: 1,
            marginBottom: 20,
          }}
        >
          {curr.hint}
        </div>

        <div
          style={{
            background: c.surface,
            border: '1px solid rgba(171,161,198,0.28)',
            borderRadius: 14,
            padding: '14px 18px',
            marginBottom: 16,
          }}
        >
          <input
            value={vals[curr.field]}
            onChange={(e) => setVals({ ...vals, [curr.field]: e.target.value })}
            placeholder={curr.ph}
            style={{
              width: '100%',
              background: 'none',
              border: 'none',
              fontFamily: "'Lora', serif",
              fontStyle: 'italic',
              fontSize: 16,
              color: c.textMid,
            }}
          />
        </div>

        <button
          type="button"
          onClick={() => (step < steps.length - 1 ? setStep(step + 1) : finish())}
          disabled={saving}
          style={{
            width: '100%',
            padding: 13,
            background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
            color: 'white',
            border: 'none',
            borderRadius: 13,
            fontFamily: "'DM Mono', monospace",
            fontSize: 9,
            letterSpacing: 2.5,
            textTransform: 'uppercase',
            cursor: 'pointer',
          }}
        >
          {saving ? '…' : step === steps.length - 1 ? "let's go →" : 'next →'}
        </button>
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              color: c.textMuted,
              letterSpacing: 1,
              textTransform: 'uppercase',
              textAlign: 'center',
              marginTop: 12,
            }}
          >
            ← back
          </button>
        )}
        {step === steps.length - 1 && (
          <button
            type="button"
            onClick={() => navigate('/home')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: "'DM Mono', monospace",
              fontSize: 8,
              color: c.textMuted,
              letterSpacing: 1,
              textTransform: 'uppercase',
              textAlign: 'center',
              marginTop: 8,
            }}
          >
            skip
          </button>
        )}
      </div>
    </div>
  );
}
