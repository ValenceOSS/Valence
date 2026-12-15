const SHOWCASE_LOG_LINES = [
  {
    level: 'info',
    source: 'playback',
    message: 'Started Dune: Part Two for Marques on Living Room TV (direct play, 4K HDR10)',
  },
  { level: 'info', source: 'scanner', message: 'Scanned Films: 2 added, 0 changed, 0 removed' },
  {
    level: 'info',
    source: 'transcoder',
    message: 'Transcoding Interstellar to 1080p H.264 with VA-API for iPhone',
  },
  { level: 'info', source: 'auth', message: 'Signed in Sam from a new device: iPad' },
  {
    level: 'warn',
    source: 'catalogue',
    message: 'Artwork lookup was slow for Blade Runner 2049 (2.4 s)',
  },
  { level: 'info', source: 'music', message: 'Made 5 new mixes for Marques' },
  {
    level: 'info',
    source: 'requests',
    message: 'Approved the request for Oppenheimer and sent it to the downloader',
  },
  { level: 'info', source: 'jobs', message: 'Built previews for 3 titles in 41 s' },
  {
    level: 'error',
    source: 'playback',
    message: 'Playback stopped on Bedroom TV: the network dropped for 12 s',
  },
  {
    level: 'info',
    source: 'playback',
    message: 'Resumed Project Hail Mary for Alex at chapter 12',
  },
  { level: 'info', source: 'server', message: 'Checked for updates: Valence is up to date' },
  { level: 'debug', source: 'transcoder', message: 'Reused 214 cached segments for Arrival' },
] as const;

export { SHOWCASE_LOG_LINES };
