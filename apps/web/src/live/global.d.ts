import type { LiveAdapter } from './adapter';

declare global {
  interface Window {
    __ROAM_LIVE__: LiveAdapter;
    __ROAM_MODE__: 'live' | 'baseline';
  }
}
