/* oxlint-disable valence/no-hard-coded-strings -- the genre names music files carry, matched against what a library holds */
import { nameKey } from '@ValenceServer/music/nameKey';

const APPLE_GENRES: readonly { words: readonly string[]; id: number }[] = [
  { words: ['hip hop', 'hiphop', 'rap', 'trap', 'drill', 'grime'], id: 18 },
  { words: ['r&b', 'rnb', 'r and b', 'soul', 'funk'], id: 15 },
  { words: ['metal'], id: 1153 },
  { words: ['alternative', 'indie', 'emo', 'punk', 'grunge'], id: 20 },
  { words: ['rock'], id: 21 },
  { words: ['dance', 'house', 'techno', 'edm', 'disco', 'drum and bass', 'garage'], id: 17 },
  { words: ['electronic', 'ambient', 'electronica', 'synth'], id: 7 },
  { words: ['country', 'americana'], id: 6 },
  { words: ['singer', 'songwriter', 'folk', 'acoustic'], id: 10 },
  { words: ['jazz'], id: 11 },
  { words: ['blues'], id: 2 },
  { words: ['reggae', 'dancehall'], id: 24 },
  { words: ['latin', 'reggaeton', 'salsa'], id: 12 },
  { words: ['classical', 'orchestral', 'opera'], id: 5 },
  { words: ['soundtrack', 'score'], id: 16 },
  { words: ['pop'], id: 14 },
];

/**
 * The Apple Music genre a genre named in a library's files belongs to, by the words in its name:
 * "UK Hip-Hop" and "Trap" are both Hip-Hop/Rap. The narrower genres are looked at first, so "Pop
 * Punk" is Alternative and "Synth-pop" Electronic rather than both being Pop.
 *
 * @param name - The genre as a file names it.
 * @returns Apple's id for the genre, or null where it is none Apple charts.
 */
const appleGenreOf = (name: string): number | null => {
  const said = ` ${nameKey(name).replace(/-/gu, ' ')} `;

  return APPLE_GENRES.find((genre) => genre.words.some((word) => said.includes(word)))?.id ?? null;
};

export { appleGenreOf };
