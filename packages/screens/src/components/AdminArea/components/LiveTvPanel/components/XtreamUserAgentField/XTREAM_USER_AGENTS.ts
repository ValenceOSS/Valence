const XTREAM_USER_AGENTS = {
  vlc: 'VLC/3.0.24 LibVLC/3.0.24',
  chrome:
    // oxlint-disable-next-line valence/no-hard-coded-strings -- a user agent, read by providers rather than by people
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
} as const;

export { XTREAM_USER_AGENTS };
