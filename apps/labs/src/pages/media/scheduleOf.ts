import { CHANNELS } from "@ValenceLabsSite/pages/media/CHANNELS";

const MINUTE_MS = 60_000;

const STAGGER_MINUTES = [0, 15, 5, 40, 25, 10, 35, 0, 20, 50, 30, 45, 5, 0];

/**
 * What is on each of the lab's channels between two moments, each channel running its few shows
 * round and round from a little before the start, staggered so they don't all change at once.
 *
 * @param from - The start, in milliseconds.
 * @param until - The end, in milliseconds.
 * @returns The programmes, each with its channel.
 */
const scheduleOf = (from: number, until: number) =>
  CHANNELS.flatMap((channel, index) => {
    const lengths = channel.shows.map(([, minutes]) => minutes);
    const cycle = lengths.reduce((sum, minutes) => sum + minutes, 0) * MINUTE_MS;

    if (cycle === 0) {
      return [];
    }

    const programmes = [];
    let at = from - ((from + (STAGGER_MINUTES[index] ?? 0) * MINUTE_MS) % cycle);
    let show = 0;

    while (at < until) {
      const [title, minutes] = channel.shows[show % channel.shows.length] ?? ["", 30];
      const endsAt = at + minutes * MINUTE_MS;

      programmes.push({
        id: `${channel.id}-${at.toString()}`,
        channelId: channel.id,
        title,
        startsAt: at,
        endsAt,
      });
      at = endsAt;
      show += 1;
    }

    return programmes;
  });

export { scheduleOf };
