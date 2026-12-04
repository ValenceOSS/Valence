/**
 * The first artist a credit names, where it names several.
 *
 * @param artist - The credit.
 * @returns The first artist.
 */
const leadArtist = (artist: string): string =>
  artist.split(/\s*(?:,|;|\s&\s|\sx\s|\sand\s|\s(?:feat\.?|ft\.?|featuring)\s)\s*/iu)[0]?.trim() ??
  artist;

export { leadArtist };
