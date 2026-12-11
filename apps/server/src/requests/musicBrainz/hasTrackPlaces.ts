import type { RequestCatalogue } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Whether an album's description says of each track which recording it is and where it is on the
 * album, as a song asked for on its own is filed by; one kept from before it said so is read again.
 *
 * @param catalogue - The album's description, or nothing where it could not be read.
 * @returns Whether it says so of every track, true where there is no description to read again.
 */
const hasTrackPlaces = (catalogue: RequestCatalogue | null): boolean =>
  (catalogue?.albums[0]?.tracks ?? []).every(
    (track) =>
      track.recordingId !== undefined && track.place !== undefined && track.disc !== undefined,
  );

export { hasTrackPlaces };
