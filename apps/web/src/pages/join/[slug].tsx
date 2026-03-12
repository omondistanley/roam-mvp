import React, { useEffect, useState } from 'react';
import { fetchJoinPage, submitRSVP, type JoinPageData, type RSVPResponse } from '../../api/join';
import { InviteCard } from '../../components/InviteCard';
import { TaskCard } from '../../components/TaskCard';

interface Props {
  slug: string;
}

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: JoinPageData }
  | { status: 'rsvped'; data: JoinPageData; response: RSVPResponse };

function getTokenFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('token');
}

export function JoinPage({ slug }: Props) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [rsvpLoading, setRsvpLoading] = useState<'yes' | 'no' | null>(null);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpEmail, setRsvpEmail] = useState('');
  const token = getTokenFromUrl();

  useEffect(() => {
    fetchJoinPage(slug, token)
      .then((data) => setState({ status: 'ready', data }))
      .catch((e) =>
        setState({
          status: 'error',
          message: e.message === '404' ? 'Invite not found' : 'Something went wrong',
        }),
      );
  }, [slug, token]);

  const handleRSVP = async (choice: 'yes' | 'no') => {
    if (state.status !== 'ready') return;
    if (!token && !rsvpName.trim()) {
      setRsvpError('Please enter your name so we know who\'s coming.');
      return;
    }
    setRsvpLoading(choice);
    setRsvpError(null);
    try {
      const result = await submitRSVP(slug, {
        response: choice,
        name: rsvpName.trim() || undefined,
        email: rsvpEmail.trim() || undefined,
        invite_token: token || undefined,
      });
      if (choice === 'yes' && result.add_to_cal_link) {
        window.open(result.add_to_cal_link, '_blank', 'noopener,noreferrer');
      }
      setState({ status: 'rsvped', data: state.data, response: result });
    } catch {
      setRsvpError('Something went wrong. Please try again.');
    } finally {
      setRsvpLoading(null);
    }
  };

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 text-sm">Loading invite…</p>
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="text-center space-y-3">
          <p className="text-5xl">😕</p>
          <h2 className="text-xl font-bold text-white">{state.message}</h2>
          <p className="text-gray-400 text-sm">Check the link and try again.</p>
        </div>
      </div>
    );
  }

  if (state.status === 'rsvped') {
    const { response, data } = state;
    const accepted = response.message.toLowerCase().includes('going');
    const hasCalLink = !!response.add_to_cal_link;

    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm space-y-5 text-center">
          <p className="text-6xl">{accepted ? '🎉' : '😔'}</p>
          <h2 className="text-2xl font-bold text-white">{response.message}</h2>

          {accepted && (
            <>
              <p className="text-gray-400 text-sm">
                {hasCalLink
                  ? 'Add the event to your calendar below.'
                  : 'The event was added to your calendar.'}
              </p>
              {hasCalLink && (
                <a
                  href={response.add_to_cal_link!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition-colors"
                >
                  <span>📅</span>
                  <span>Add to calendar</span>
                </a>
              )}
            </>
          )}

          <div className="pt-4 border-t border-gray-800 space-y-3">
            <p className="text-gray-400 text-sm">Get the app to create and manage your own plans.</p>
            <a
              href="/"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-medium transition-colors"
            >
              Open Roam
            </a>
          </div>

          <p className="text-xs text-gray-600">
            Organised by {data.organizer_display_name}
          </p>
        </div>
      </div>
    );
  }

  // status === 'ready'
  const { data } = state;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm space-y-4">
        <InviteCard data={data} />

        {data.task_for_viewer && <TaskCard task={data.task_for_viewer} />}

        {/* Suggested time slots */}
        {data.suggested_times.length > 0 && (
          <div className="rounded-2xl bg-gray-900 border border-gray-800 p-4 space-y-2">
            <p className="text-xs font-semibold text-purple-400 uppercase tracking-wide">
              Suggested times
            </p>
            {data.suggested_times.slice(0, 3).map((slot, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-gray-300">
                  {slot.icon}{' '}
                  {new Date(slot.datetime).toLocaleString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
                {slot.calendar_link && (
                  <a
                    href={slot.calendar_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-purple-400 hover:text-purple-300"
                  >
                    + Cal
                  </a>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Who's in / invitees list */}
        {data.invitees && data.invitees.length > 0 && (
          <div className="rounded-2xl bg-gray-900 border border-gray-800 p-4 space-y-2">
            <p className="text-xs font-semibold text-purple-400 uppercase tracking-wide">
              Who&apos;s coming
            </p>
            {(data.invitees as Array<{ display_name: string; username?: string | null; rsvp_status: string }>).map((inv, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-gray-300">
                  {inv.username ? `@${inv.username}` : inv.display_name}
                </span>
                <span className="text-gray-500 text-xs">{inv.rsvp_status}</span>
              </div>
            ))}
          </div>
        )}

        {/* Name/email for RSVP identification when no token */}
        {!token && (
          <div className="space-y-2">
            <input
              type="text"
              placeholder="Your name (so we know who's coming)"
              value={rsvpName}
              onChange={(e) => setRsvpName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
            <input
              type="email"
              placeholder="Email (optional)"
              value={rsvpEmail}
              onChange={(e) => setRsvpEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        )}

        {/* RSVP buttons */}
        <div className="flex flex-col gap-3">
          <button
            onClick={() => handleRSVP('yes')}
            disabled={rsvpLoading !== null}
            className="w-full py-4 rounded-xl bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white font-semibold text-lg transition-colors disabled:opacity-50"
          >
            {rsvpLoading === 'yes' ? '⏳ Saving…' : "✅ I'm in!"}
          </button>

          <button
            onClick={() => handleRSVP('no')}
            disabled={rsvpLoading !== null}
            className="w-full py-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium transition-colors disabled:opacity-50"
          >
            {rsvpLoading === 'no' ? '⏳ Saving…' : "Can't make it"}
          </button>

          {rsvpError && <p className="text-red-400 text-sm text-center">{rsvpError}</p>}
        </div>

        <p className="text-center text-xs text-gray-600 pt-2">
          Powered by{' '}
          <a href="https://roam.app" className="text-purple-400 hover:underline">
            Roam
          </a>
        </p>
      </div>
    </div>
  );
}
