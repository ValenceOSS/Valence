import type { LiveProgramme } from '@ValenceContracts/schemas/LiveTv';
import { GUIDE_HOURS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/GUIDE_HOURS';

const HALF_HOUR_MS = 30 * 60 * 1000;

const SCHEDULE: readonly (readonly (readonly [string, number])[])[] = [
  [
    ['BBC News at Six', 1],
    ['The One Show', 1],
    ['EastEnders', 1],
    ['Gladiators', 3],
  ],
  [
    ['Only Connect', 1],
    ['University Challenge', 1],
    ['Gardeners’ World', 2],
    ['Newsnight', 2],
  ],
  [
    ['Emmerdale', 1],
    ['Coronation Street', 2],
    ['ITV News', 1],
    ['The Chase', 2],
  ],
  [
    ['The Great British Bake Off', 3],
    ['Gogglebox', 2],
    ['Channel 4 News', 1],
  ],
  [
    ['Paddington 2', 4],
    ['Arrival', 2],
  ],
];

const SHOWCASE_PROGRAMMES: readonly LiveProgramme[] = SCHEDULE.flatMap((day, row) => {
  let at = GUIDE_HOURS.from;

  return day.map(([title, halves]) => {
    const startsAt = at;
    at += halves * HALF_HOUR_MS;

    return {
      channelId: `00000000-0000-4000-8000-00000000c00${row.toString()}`,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(at).toISOString(),
      title,
      subtitle: null,
      description: null,
      category: null,
    };
  });
});

export { SHOWCASE_PROGRAMMES };
