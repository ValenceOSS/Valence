type Heard = { address: string; isReachable: boolean };

/**
 * Keeps whether the admin's own MusicBrainz server answered the last time it was asked.
 *
 * @returns A way to say what it did, which tells whether that changed, and to read it back.
 */
const createMusicBrainzReachability = () => {
  let last: Heard | null = null;

  return {
    heard: (address: string, isReachable: boolean): boolean => {
      const isChanged = last?.address !== address || last.isReachable !== isReachable;

      last = { address, isReachable };

      return isChanged;
    },
    of: (address: string): boolean | null =>
      last !== null && last.address === address ? last.isReachable : null,
  };
};

const musicBrainzReachability = createMusicBrainzReachability();

export { musicBrainzReachability };
