import React, { useState } from 'react';
import { submitRSVP, type RSVPResponse } from '../api/join';

interface Props {
  slug: string;
  calLink: string | null;
  onDone: (response: RSVPResponse) => void;
}

export function RSVPButtons({ slug, onDone }: Props) {
  const [loading, setLoading] = useState<'yes' | 'no' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handle = async (response: 'yes' | 'no') => {
    setLoading(response);
    setError(null);
    try {
      const result = await submitRSVP(slug, { response });
      onDone(result);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <button
        onClick={() => handle('yes')}
        disabled={loading !== null}
        className="w-full py-4 rounded-xl bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white font-semibold text-lg transition-colors disabled:opacity-50"
      >
        {loading === 'yes' ? '⏳ Saving…' : "✅ I'm in!"}
      </button>

      <button
        onClick={() => handle('no')}
        disabled={loading !== null}
        className="w-full py-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium transition-colors disabled:opacity-50"
      >
        {loading === 'no' ? '⏳ Saving…' : "Can't make it"}
      </button>

      {error && <p className="text-red-400 text-sm text-center">{error}</p>}
    </div>
  );
}
