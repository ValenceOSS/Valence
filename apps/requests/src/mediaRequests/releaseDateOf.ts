import type { ReleaseWait } from '@ValenceContracts/schemas/QualityProfile';
import type { MediaRequestRecord } from '@ValenceRequests/mediaRequests/MediaRequestRecord';

const DAYS_FROM_CINEMAS_TO_HOME = 90;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The day a requested film is held until before it is searched for, by what its quality profile
 * waits for. For its release at home, digital or on disc, that release; the other of the two where
 * the catalogue does not know that one; or three months after cinemas where it knows neither. For
 * cinemas, as Radarr's In Cinemas, the day it opened, or its first release at home where the
 * catalogue knows of no cinema release. A series is never held as a whole — each episode waits for
 * its own air date.
 *
 * @param request - The request.
 * @param waitFor - What its quality profile waits for.
 * @returns The day, or null where there is nothing to wait for.
 */
const releaseDateOf = (
  { kind, releaseDates }: Pick<MediaRequestRecord, 'kind' | 'releaseDates'>,
  waitFor: ReleaseWait,
): string | null => {
  if (kind === 'series') {
    return null;
  }

  const { theatrical, digital, physical } = releaseDates;

  if (waitFor === 'cinemas') {
    return theatrical ?? [digital, physical].filter((day) => day !== null).toSorted()[0] ?? null;
  }

  const other = waitFor === 'digital' ? physical : digital;
  const afterCinemas =
    theatrical === null
      ? null
      : new Date(Date.parse(theatrical) + DAYS_FROM_CINEMAS_TO_HOME * DAY_MS)
          .toISOString()
          .slice(0, 10);

  return releaseDates[waitFor] ?? other ?? afterCinemas;
};

export { releaseDateOf };
