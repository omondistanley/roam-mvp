import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';

export function LoginScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'google' | 'phone'>('google');
  const [phoneStep, setPhoneStep] = useState<'enter' | 'otp'>('enter');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const isDevMode = api.auth.isDevMode();

  const handleGoogle = async () => {
    if (isDevMode) {
      await handleDevBypass();
      return;
    }
    setLoading(true);
    // TODO: trigger Firebase/Google OAuth when auth enabled
    setTimeout(() => setLoading(false), 500);
  };

  const handlePhoneSend = () => {
    setPhoneStep('otp');
  };

  const handlePhoneVerify = async () => {
    if (isDevMode) {
      await handleDevBypass();
      return;
    }
    setLoading(true);
    // TODO: POST /auth/otp/verify when auth enabled
    setTimeout(() => setLoading(false), 500);
  };

  const handleDevBypass = async () => {
    setLoading(true);
    try {
      const u = await api.users.me();
      if (u?.is_onboarded) {
        navigate('/home');
      } else {
        navigate('/onboard');
      }
    } catch {
      navigate('/onboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 24px 16px',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div style={{ textAlign: 'center', padding: '28px 0 24px' }}>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 42, color: c.text, lineHeight: 1 }}>
            roam
          </div>
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 7.5,
              color: c.textMuted,
              letterSpacing: 3,
              textTransform: 'uppercase',
              marginTop: 6,
            }}
          >
            plan together · spring 2026
          </div>
        </div>

        <div
          style={{
            margin: '0 0 12px',
            display: 'flex',
            background: 'rgba(223,221,242,0.4)',
            borderRadius: 12,
            padding: 3,
          }}
        >
          {(['google', 'phone'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => { setTab(t); setPhoneStep('enter'); }}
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
              {t === 'google' ? '⬤ Google' : '◎ Phone'}
            </button>
          ))}
        </div>

        {tab === 'google' && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 8.5,
                color: c.textMuted,
                letterSpacing: 1,
                marginBottom: 14,
                textAlign: 'center',
                lineHeight: 1.8,
              }}
            >
              Sign in to sync your Google calendar for smart scheduling
            </div>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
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
              {loading ? '…' : 'Continue with Google →'}
            </button>
          </div>
        )}

        {tab === 'phone' && (
          <div style={{ marginBottom: 16 }}>
            {phoneStep === 'enter' && (
              <>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8 }}>Phone number</div>
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center',
                    background: c.surface,
                    border: '1px solid rgba(171,161,198,0.28)',
                    borderRadius: 13,
                    padding: '12px 16px',
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: c.textMuted }}>+1</span>
                  <input
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="(555) 000-0000"
                    style={{
                      flex: 1,
                      background: 'none',
                      border: 'none',
                      fontFamily: "'Lora', serif",
                      fontStyle: 'italic',
                      fontSize: 14,
                      color: c.textMid,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handlePhoneSend}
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
                  Send code →
                </button>
              </>
            )}
            {phoneStep === 'otp' && (
              <>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7.5, color: c.textMuted, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8 }}>6-digit code</div>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 10 }}>
                  {otp.map((v, i) => (
                    <input
                      key={i}
                      maxLength={1}
                      value={v}
                      onChange={(e) => {
                        const next = [...otp];
                        next[i] = e.target.value.slice(-1);
                        setOtp(next);
                      }}
                      style={{
                        width: 38,
                        height: 44,
                        textAlign: 'center',
                        background: c.surface,
                        border: '1px solid rgba(171,161,198,0.35)',
                        borderRadius: 10,
                        fontFamily: "'DM Serif Display', serif",
                        fontSize: 18,
                        color: c.loganDark,
                      }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handlePhoneVerify}
                  disabled={loading}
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
                  {loading ? '…' : 'Verify →'}
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneStep('enter')}
                  style={{
                    marginTop: 8,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 8,
                    color: c.textMuted,
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                    width: '100%',
                    textAlign: 'center',
                  }}
                >
                  ← Back
                </button>
              </>
            )}
          </div>
        )}

        {isDevMode && (
          <div
            style={{
              margin: '0 0 14px',
              padding: '12px 14px',
              background: 'rgba(223,221,242,0.4)',
              border: '1px dashed rgba(123,111,168,0.4)',
              borderRadius: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 7,
                color: c.loganDeep,
                letterSpacing: 2,
                textTransform: 'uppercase',
              }}
            >
              ◌ live mode · dev bypass
            </div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 8,
                color: c.textMuted,
                lineHeight: 1.6,
              }}
            >
              auth_enabled=false — tap below to skip firebase and connect to the api directly.
            </div>
            <button
              type="button"
              onClick={handleDevBypass}
              disabled={loading}
              aria-label="Skip authentication and continue to app"
              style={{
                width: '100%',
                padding: 13,
                background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                color: 'white',
                border: 'none',
                borderRadius: 13,
                fontFamily: "'DM Mono', monospace",
                fontSize: 8.5,
                letterSpacing: 2.5,
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              {loading ? '…' : '→ skip auth & continue'}
            </button>
          </div>
        )}

        <div
          style={{
            margin: '0 0 20px',
            background: `linear-gradient(140deg,${c.lavender},${c.pink})`,
            borderRadius: 20,
            padding: 20,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 7,
              color: c.loganDeep,
              letterSpacing: 2,
              textTransform: 'uppercase',
              marginBottom: 10,
            }}
          >
            what roam does
          </div>
          {[
            'save ideas with a quick note or reel',
            'ai parses who, when & tasks',
            'friends rsvp via link — no app needed',
            'calendar slots suggested automatically',
          ].map((f, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                marginBottom: 7,
                fontFamily: 'Lora, serif',
                fontStyle: 'italic',
                fontSize: 12.5,
                color: c.text,
                lineHeight: 1.4,
              }}
            >
              <span style={{ fontSize: 11, marginTop: 1 }}>◈</span>
              <span>{f}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 20, textAlign: 'center' }}>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 7, color: c.textMuted, letterSpacing: 1.5, lineHeight: 2 }}>
            Firebase · Google
          </div>
        </div>
      </div>
    </div>
  );
}
