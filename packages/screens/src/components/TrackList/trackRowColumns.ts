const COLUMNS = {
  narrow: {
    album:
      'grid-cols-[2rem_minmax(0,1fr)_1.5rem_3rem_2rem] md:grid-cols-[2rem_minmax(0,1.4fr)_minmax(0,1fr)_1.5rem_3rem_2rem]',
    plain: 'grid-cols-[2rem_minmax(0,1fr)_1.5rem_3rem_2rem]',
  },
  asking: {
    album:
      'grid-cols-[2rem_minmax(0,1fr)_6rem_3rem_2rem] md:grid-cols-[2rem_minmax(0,1.4fr)_minmax(0,1fr)_6rem_3rem_2rem]',
    plain: 'grid-cols-[2rem_minmax(0,1fr)_6rem_3rem_2rem]',
  },
} as const;

/**
 * The columns a row of a song list is laid out in, the same for a song as for one missing from it,
 * so the two line up. Every column but the song's and its album's is of a fixed width, whatever a
 * row holds in it, so a row whose like button is narrower than another's Request button does not
 * shift its album and length along; the column those buttons sit in is widened for a Request
 * button only in a list that has one.
 *
 * @param showsAlbum - Whether the list names each song's album.
 * @param hasRequests - Whether any song missing from the list can be asked for from its row.
 * @returns The grid's classes.
 */
const trackRowColumns = (showsAlbum: boolean, hasRequests = false): string =>
  COLUMNS[hasRequests ? 'asking' : 'narrow'][showsAlbum ? 'album' : 'plain'];

export { trackRowColumns };
