import React, { createContext, useContext, useMemo } from 'react';
import { createLiveAdapter, type LiveAdapter } from '../live/adapter';

const RoamApiContext = createContext<LiveAdapter | null>(null);

export function RoamApiProvider({ children }: { children: React.ReactNode }) {
  const adapter = useMemo(() => createLiveAdapter(), []);
  return (
    <RoamApiContext.Provider value={adapter}>
      {children}
    </RoamApiContext.Provider>
  );
}

export function useRoamApi(): LiveAdapter {
  const ctx = useContext(RoamApiContext);
  if (!ctx) throw new Error('useRoamApi must be used within RoamApiProvider');
  return ctx;
}

export function useRoamApiOptional(): LiveAdapter | null {
  return useContext(RoamApiContext);
}
