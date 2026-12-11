import { createAudioPlayer } from 'expo-audio';
import { dressTheSystemsPlayer } from '@ValenceTv/audio/dressTheSystemsPlayer';
import type { PreviewAudio } from '@ValenceClient/music/PreviewAudio';

const STATUS_EVERY_MS = 250;

let made: PreviewAudio | null = null;

/**
 * The television's audio for song previews, a player of its own apart from the music's, made once
 * and kept.
 *
 * @returns The audio.
 */
const theTvsPreviewAudio = (): PreviewAudio => {
  made ??= dressTheSystemsPlayer(createAudioPlayer(null, { updateInterval: STATUS_EVERY_MS }));

  return made;
};

export { theTvsPreviewAudio };
