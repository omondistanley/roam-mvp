import React from 'react';

interface Props {
  task: string;
}

export function TaskCard({ task }: Props) {
  return (
    <div className="rounded-xl bg-pink-900/40 border-2 border-pink-600/60 p-4 shadow-lg">
      <p className="text-xs font-bold text-pink-400 uppercase tracking-wider mb-2">
        ◈ You have a task
      </p>
      <p className="text-white text-base font-medium">🎯 {task}</p>
    </div>
  );
}
