import { fetchPicks } from '@ValenceClient/music/fetchMusic';
import type { MusicPlayer } from '@ValenceClient/music/createMusicPlayer';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import { say } from '@ValenceI18n/say';

const SEEDS_PLAYED = 5;

/**
 * Starts a radio from something: a few of its own songs first, in a shuffled order, then songs like
 * them, the player adding more of the same as it nears the end so it never runs out.
 *
 * @param player - The player to start it on.
 * @param seed - The songs it starts from.
 * @param from - What it starts from, as the music section's address knows it, such as `artist:…`.
 * @param name - What it starts from, as somebody knows it, for the radio's name.
 */
const startRadio = async (
  player: MusicPlayer,
  seed: readonly MusicTrack[],
  from: string,
  name: string,
): Promise<void> => {
  if (seed.length === 0) {
    return;
  }

  const first = [...seed].sort(() => Math.random() - 0.5).slice(0, SEEDS_PLAYED);
  const picks = await fetchPicks(seed.map((track) => track.id));
  const played = new Set(first.map((track) => track.id));

  player.play([...first, ...picks.filter((track) => !played.has(track.id))], 0, {
    source: { kind: 'radio', id: from, name: say('client.music.radioOf', { name }) },
  });
};

export { startRadio };
