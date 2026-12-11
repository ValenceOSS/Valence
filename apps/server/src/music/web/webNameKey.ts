import { nameKey } from '@ValenceServer/music/nameKey';

const DASHES = /[‐-―−]/gu;

/**
 * A name as compared with an online catalogue's spelling of it, such as Apple Music's or Deezer's:
 * as the library compares names, and with every kind of dash read as a hyphen, since MusicBrainz
 * writes "alt‐J" with a hyphen of its own where the catalogues type a plain one.
 *
 * @param name - The name.
 * @returns What it is compared by.
 */
const webNameKey = (name: string): string => nameKey(name.replace(DASHES, '-'));

export { webNameKey };
