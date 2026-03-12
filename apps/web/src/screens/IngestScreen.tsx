import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoamApi } from '../context/RoamApiContext';
import { useTheme } from '../context/ThemeContext';
import type { LiveIngestJob } from '../live/types';

const PIPELINE_STEPS = [
  { key: 'queued', label: 'Queued' },
  { key: 'processing', label: 'Fetching reel & analyzing…' },
  { key: 'done', label: 'Saving idea' },
];

export function IngestScreen() {
  const api = useRoamApi();
  const navigate = useNavigate();
  const { theme: c } = useTheme();
  const [url, setUrl] = useState('');
  const [phase, setPhase] = useState<'idle' | 'submitting' | 'polling' | 'done' | 'failed'>('idle');
  const [job, setJob] = useState<LiveIngestJob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stopPollRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (stopPollRef.current) stopPollRef.current();
    };
  }, []);

  const startIngest = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setError(null);
    setPhase('submitting');
    setJob(null);
    try {
      const submitted = await api.ingest.submit(trimmed);
      setJob(submitted);
      setPhase('polling');
      stopPollRef.current = api.ingest.poll(
        submitted.id,
        (j) => {
          setJob(j);
          if (j.status === 'done' || j.status === 'failed') {
            if (stopPollRef.current) {
              stopPollRef.current();
              stopPollRef.current = null;
            }
            setPhase(j.status === 'done' ? 'done' : 'failed');
          }
        },
        2000,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start ingest');
      setPhase('idle');
    }
  };

  const viewIdea = () => {
    if (job?.idea_id) navigate(`/ideas/${job.idea_id}`);
  };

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
          ingest reel
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 18px 16px' }}>
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: 22,
              color: c.text,
              marginBottom: 4,
            }}
          >
            Drop a reel
          </div>
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 8.5,
              color: c.textMuted,
              letterSpacing: 1,
              lineHeight: 1.7,
            }}
          >
            Paste a TikTok or Instagram link — we’ll extract the idea.
          </div>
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
            marginBottom: 16,
          }}
        >
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={phase !== 'idle'}
            placeholder="https://www.tiktok.com/… or instagram.com/…"
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              fontFamily: "'Lora', serif",
              fontSize: 12,
              fontStyle: 'italic',
              color: c.textMid,
            }}
          />
          <button
            type="button"
            onClick={startIngest}
            disabled={phase !== 'idle' || !url.trim()}
            style={{
              width: 32,
              height: 32,
              background:
                phase !== 'idle'
                  ? c.lavenderDeep
                  : `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
              borderRadius: '50%',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: phase !== 'idle' ? 'default' : 'pointer',
              color: 'white',
              fontSize: 13,
            }}
          >
            {phase === 'submitting' || phase === 'polling' ? '◌' : '↑'}
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: 12,
              background: 'rgba(242,184,203,0.2)',
              border: `1px solid ${c.pinkDeep}`,
              borderRadius: 12,
              color: c.text,
              fontFamily: "'DM Mono', monospace",
              fontSize: 9,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        {(phase === 'polling' || phase === 'done' || phase === 'failed') && job && (
          <div
            style={{
              background: c.surface,
              border: '1px solid rgba(171,161,198,0.2)',
              borderRadius: 16,
              padding: '14px 16px',
              marginBottom: 16,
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
              pipeline
            </div>
            {PIPELINE_STEPS.map((step, i) => {
              const done =
                (step.key === 'queued' && job.status !== 'queued') ||
                (step.key === 'processing' &&
                  (job.status === 'processing' || job.status === 'done' || job.status === 'failed')) ||
                (step.key === 'done' && (job.status === 'done' || job.status === 'failed'));
              const active = job.status === step.key || (job.status === 'processing' && step.key === 'processing');
              return (
                <div
                  key={step.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 0',
                    borderBottom:
                      i < PIPELINE_STEPS.length - 1 ? '1px solid rgba(171,161,198,0.1)' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {done ? (
                      <span style={{ fontSize: 11, color: c.greenDot }}>✓</span>
                    ) : active ? (
                      <span
                        style={{
                          display: 'inline-block',
                          animation: 'spin 1s linear infinite',
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 11,
                          color: c.loganDeep,
                        }}
                      >
                        ◌
                      </span>
                    ) : (
                      <div
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: '50%',
                          background: 'rgba(171,161,198,0.4)',
                        }}
                      />
                    )}
                  </div>
                  <span
                    style={{
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 8.5,
                      color: done ? c.greenDot : active ? c.loganDeep : c.textMuted,
                    }}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {phase === 'done' && job?.idea_id && (
          <>
            <div
              style={{
                background: `linear-gradient(145deg,rgba(223,221,242,0.6),rgba(250,220,228,0.35))`,
                border: '1px solid rgba(171,161,198,0.2)',
                borderRadius: 16,
                padding: 16,
                marginBottom: 16,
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
                Idea created from reel
              </div>
              <button
                type="button"
                onClick={viewIdea}
                style={{
                  width: '100%',
                  padding: '11px 0',
                  background: `linear-gradient(135deg,${c.loganDeep},${c.loganDark})`,
                  color: 'white',
                  border: 'none',
                  borderRadius: 12,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 9,
                  letterSpacing: 1.5,
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                view idea →
              </button>
            </div>
          </>
        )}

        {phase === 'failed' && job?.error && (
          <div
            style={{
              padding: 12,
              background: 'rgba(242,184,203,0.2)',
              border: `1px solid ${c.pinkDeep}`,
              borderRadius: 12,
              fontFamily: "'DM Mono', monospace",
              fontSize: 9,
              color: c.text,
            }}
          >
            {job.error}
          </div>
        )}

        {phase === 'idle' && (
          <div
            style={{
              background: 'rgba(250,220,228,0.25)',
              border: '1px solid rgba(242,184,203,0.4)',
              borderRadius: 14,
              padding: 14,
            }}
          >
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 7,
                color: c.pinkDeep,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              What we extract
            </div>
            {[
              'Title & description',
              'Activity type + effort level',
              'Location (when available)',
              'Suggested tags',
              'Indoor / outdoor · time of day',
            ].map((f, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  marginBottom: 6,
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 8.5,
                  color: c.textMid,
                }}
              >
                <span style={{ fontSize: 9, color: c.pinkDeep }}>◈</span>
                {f}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
