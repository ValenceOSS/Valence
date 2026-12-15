import type { BrowserPlayerGap } from '@ValenceClient/playback/BrowserPlayerGap';

type BrowserPlayer =
  | { state: 'checking' }
  | { state: 'ready' }
  | { state: 'partial'; gap: BrowserPlayerGap }
  | { state: 'missing'; gap: BrowserPlayerGap };

export type { BrowserPlayer };
