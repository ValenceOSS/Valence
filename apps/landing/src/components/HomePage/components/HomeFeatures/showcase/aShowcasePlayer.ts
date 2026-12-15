import { createMusicPlayer } from '@ValenceClient/music/createMusicPlayer';
import type { MusicPlayer } from '@ValenceClient/music/createMusicPlayer';
import { DEFAULT_MUSIC_PREFERENCES } from '@ValenceClient/music/musicPreferences';
import { SHOWCASE_MUSIC_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_MUSIC_LIBRARY';

const ESPRESSO = {
  id: '00000000-0000-4000-8000-000000000401',
  libraryId: SHOWCASE_MUSIC_LIBRARY.id,
  title: 'Espresso',
  artists: [
    { id: '00000000-0000-4000-8000-000000000201', name: 'Sabrina Carpenter', pictureUrl: null },
  ],
  album: {
    id: '00000000-0000-4000-8000-000000000101',
    title: 'Short n’ Sweet',
    hasArtwork: true,
    releaseGroupId: null,
  },
  discNumber: 1,
  trackNumber: 2,
  durationSeconds: 175,
  codec: 'flac',
  isLossless: true,
  isExplicit: false,
  bitDepth: 24,
  sampleRate: 48_000,
  bitrateKbps: null,
  hasLyrics: true,
  videoKey: null,
  isFavourite: true,
  loudness: null,
};

/**
 * A music player that makes no sound, holding one song paused part of the way through, so the
 * landing can show the bar a listener sees.
 *
 * @returns The player.
 */
const aShowcasePlayer = (): MusicPlayer => {
  const player = createMusicPlayer({
    audio: {
      src: '',
      currentTime: 68,
      duration: ESPRESSO.durationSeconds,
      volume: 1,
      muted: false,
      paused: true,
      play: () => Promise.resolve(),
      pause: () => undefined,
      addEventListener: () => undefined,
    },
    streamUrl: () => '',
    canPlay: () => true,
    fetchTracks: () => Promise.resolve([ESPRESSO]),
    report: () => undefined,
    command: () => Promise.resolve(false),
    preferences: { read: () => DEFAULT_MUSIC_PREFERENCES, save: () => undefined },
    now: () => Date.now(),
  });

  player.play([ESPRESSO], 0, { isPlaying: false, positionSeconds: 68 });

  return player;
};

export { aShowcasePlayer };
