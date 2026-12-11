import type { CatalogueTitleDetail } from '@ValenceContracts/schemas/CatalogueTitle';

const STILL_READING_EVERY_MS = 1500;

const MOST_READS_WHILE_READING = 20;

/**
 * How soon a title's page asks the server about it again: as often as asked while a request for it
 * is moving, every second and a half while the server is still reading part of it, such as an
 * album's details from Apple Music, for half a minute at most, and otherwise not at all.
 *
 * @param title - What the server last said of it, where it has said anything.
 * @param reads - How many times it has answered so far.
 * @param whileRequestedMs - How often to ask while a request for it is moving.
 * @returns How long to wait before asking again, or false not to.
 */
const askableReadAgainIn = (
  title: CatalogueTitleDetail | undefined,
  reads: number,
  whileRequestedMs: number,
): number | false =>
  title?.standing.status === 'requested'
    ? whileRequestedMs
    : title?.isStillReading === true && reads < MOST_READS_WHILE_READING
      ? STILL_READING_EVERY_MS
      : false;

export { askableReadAgainIn };
