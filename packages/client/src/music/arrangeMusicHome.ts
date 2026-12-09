import { MUSIC_HOME_SECTIONS } from '@ValenceContracts/schemas/MusicPreferences';
import type { MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';

/**
 * The sections of the music home in the order the profile put them, each once, with any it never
 * placed after them in their usual order, and those it hid set apart.
 *
 * @param order - The order chosen, which may leave sections out.
 * @param hidden - The sections hidden.
 * @returns The sections drawn, in order, and those hidden, in the same order.
 */
const arrangeMusicHome = (
  order: readonly MusicHomeSection[],
  hidden: readonly MusicHomeSection[],
): { shown: MusicHomeSection[]; hidden: MusicHomeSection[] } => {
  const every = [...new Set([...order, ...MUSIC_HOME_SECTIONS])];
  const isHidden = new Set(hidden);

  return {
    shown: every.filter((section) => !isHidden.has(section)),
    hidden: every.filter((section) => isHidden.has(section)),
  };
};

export { arrangeMusicHome };
