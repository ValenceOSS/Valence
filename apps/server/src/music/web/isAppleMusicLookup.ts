/**
 * Whether an address is Apple's music catalogue finding an artist or listing an artist's or an
 * album's records and songs, rather than a podcast, a chart or a radio station.
 *
 * @param url - The address.
 * @returns Whether it is one.
 */
const isAppleMusicLookup = (url: string): boolean => {
  const { host, pathname, searchParams } = new URL(url);
  const entity = searchParams.get('entity');

  return (
    host === 'itunes.apple.com' &&
    ((pathname === '/search' && entity === 'musicArtist') ||
      (pathname === '/lookup' && (entity === 'album' || entity === 'song')))
  );
};

export { isAppleMusicLookup };
