/**
 * Whether an address is MusicBrainz describing one release group or listing its releases.
 *
 * @param url - The address.
 * @returns Whether it is one.
 */
const isAnAlbumLookup = (url: string): boolean => {
  const { host, pathname, searchParams } = new URL(url);

  return (
    host === 'musicbrainz.org' &&
    ((pathname === '/ws/2/release' && searchParams.has('release-group')) ||
      pathname.startsWith('/ws/2/release-group/'))
  );
};

export { isAnAlbumLookup };
