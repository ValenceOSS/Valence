import type { LiveGuide } from '@ValenceContracts/schemas/LiveTv';
import { SHOWCASE_CHANNELS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_CHANNELS';

const HALF_HOUR = 30 * 60 * 1000;

/**
 * The landing's still guide: a handful of channels, each with a programme on every half hour or hour
 * from a little before the time asked from until the time asked until.
 *
 * @param from - When the guide starts.
 * @param until - When the guide ends.
 * @returns The guide.
 */
const showcaseGuideOf = (from: number, until: number): LiveGuide => {
  const start = Math.floor(from / HALF_HOUR) * HALF_HOUR - HALF_HOUR;
  const channels = SHOWCASE_CHANNELS.map((channel, at) => ({
    id: `00000000-0000-4000-8000-0000000005${at.toString().padStart(2, '0')}`,
    sourceId: '00000000-0000-4000-8000-000000000500',
    number: (101 + at).toString(),
    name: channel.name,
    group: channel.group,
    region: null,
    health: null,
    checkedAt: null,
    hasLogo: false,
    isFavourite: at < 2,
    isEmbedded: false,
    isAdult: false,
    archiveDays: null,
  }));

  const programmes = SHOWCASE_CHANNELS.flatMap((channel, at) => {
    const made = [];
    let startsAt = start;
    let turn = at;

    while (startsAt < until) {
      const length = ((turn + at) % 3 === 0 ? 2 : 1) * HALF_HOUR;
      const title = channel.shows[turn % channel.shows.length] ?? channel.name;

      made.push({
        channelId: channels[at]?.id ?? '',
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(startsAt + length).toISOString(),
        title,
        subtitle: null,
        description: null,
        category: channel.group,
      });
      startsAt += length;
      turn += 1;
    }

    return made;
  });

  return { hasProxy: false, channels, programmes };
};

export { showcaseGuideOf };
