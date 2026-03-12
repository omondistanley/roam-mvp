import React from 'react';
import type { JoinPageData } from '../api/join';

interface Props {
  data: JoinPageData;
}

export function InviteCard({ data }: Props) {
  const formattedDate = data.plan_datetime
    ? new Date(data.plan_datetime).toLocaleString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-purple-900 via-indigo-900 to-gray-900 p-6 shadow-2xl">
      <div className="text-4xl mb-3">🌍</div>
      <h1 className="text-2xl font-bold text-white mb-1">{data.title}</h1>
      <p className="text-purple-300 text-sm mb-4">
        Organised by{' '}
        <span className="font-semibold text-white">{data.organizer_display_name}</span>
        {' '}
        <span className="text-purple-400">{data.organizer_username}</span>
      </p>

      {formattedDate && (
        <div className="flex items-center gap-2 text-gray-300 text-sm mb-2">
          <span>📅</span>
          <span>{formattedDate}</span>
        </div>
      )}

      {data.location_name && (
        <div className="flex items-center gap-2 text-gray-300 text-sm mb-4">
          <span>📍</span>
          <span>{data.location_name}</span>
        </div>
      )}

      {data.attendees.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-purple-400 uppercase tracking-wide mb-2">
            Who's in
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            {data.attendees.map((a, i) => (
              <div key={i} className="flex items-center gap-1">
                {a.photo_url ? (
                  <img
                    src={a.photo_url}
                    alt={a.display_name}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-purple-700 flex items-center justify-center text-xs font-bold text-white">
                    {a.display_name[0].toUpperCase()}
                  </div>
                )}
                <span className="text-sm text-gray-300">{a.display_name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
