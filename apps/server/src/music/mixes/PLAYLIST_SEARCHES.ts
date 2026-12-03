/* oxlint-disable valence/no-hard-coded-strings -- searches sent to Deezer to find playlists, which nobody reads */
const PLAYLIST_SEARCHES = {
  chill: 'chill vibes',
  workout: 'workout hits',
  focus: 'focus music',
  decade: (decade: string) => `${decade}s hits`,
} as const;

export { PLAYLIST_SEARCHES };
