const VERSION_TAGS =
  /\s*[([]\s*(?:feat\.?|ft\.?|featuring|with|remaster(?:ed)?|\d{4}\s+remaster(?:ed)?|live|mono|stereo|radio edit|single version|album version|explicit|clean|deluxe)[^)\]]*[)\]]/giu;

const VERSION_SUFFIX =
  /\s+-\s+(?:remaster(?:ed)?|\d{4}\s+remaster(?:ed)?|live|mono|stereo|radio edit|single version|album version|from\b).*$/iu;

/**
 * Brings a song's title or artist down to what two copies of it agree on: no case, accents or
 * punctuation, no credits for who it features, and no tags for a remaster, a live take or an edit.
 *
 * @param name - The title or artist.
 * @returns What is left, for comparing.
 */
const normaliseSongName = (name: string): string =>
  name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(VERSION_TAGS, '')
    .replace(VERSION_SUFFIX, '')
    .replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.*$/iu, '')
    .replace(/&/gu, ' and ')
    .toLowerCase()
    .replace(/^the\s+/u, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export { normaliseSongName };
