import { formatDuration } from '@ValenceCore/functions/formatDuration';

/**
 * Writes a moment as a clock reads it, to the tenth of a second where it falls between seconds, so
 * a marker set to the tenth reads back as it was set.
 *
 * @param seconds - The moment.
 * @returns The clock, such as `1:23` or `1:23.4`.
 */
const clockToTheTenth = (seconds: number): string => {
  const tenths = Math.round(Math.max(seconds, 0) * 10);
  const clock = formatDuration(Math.floor(tenths / 10));

  return tenths % 10 === 0 ? clock : `${clock}.${(tenths % 10).toString()}`;
};

export { clockToTheTenth };
