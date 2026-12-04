type FakeXtreamCategory = { category_id: string; category_name: string; parent_id: number };

type FakeXtreamStream = {
  num: number;
  name: string;
  stream_type: 'live';
  stream_id: number;
  stream_icon: string;
  epg_channel_id: string;
  added: string;
  is_adult: string;
  category_id: string;
  category_ids: number[];
  custom_sid: string;
  tv_archive: number;
  direct_source: string;
  tv_archive_duration: number;
};

type FakeXtreamLineup = { categories: FakeXtreamCategory[]; streams: FakeXtreamStream[] };

const REGIONS = ['UK', 'US', 'DE', 'FR', 'ES', 'IT', 'NL', 'CA', 'AU', 'IE'] as const;

const GENRES = [
  'News',
  'Sport',
  'Entertainment',
  'Kids',
  'Films',
  'Music',
  'Documentaries',
  'Adult',
];

const ARCHIVE_DAYS = 3;

const ADDED = '1764547200';

const FIRST_STREAM_ID = 10_000;

const STREAM_ID_STEP = 3;

/**
 * The name of one category, a region and a genre as providers group them, every genre of one
 * region before the next region, and numbered once every region has had every genre.
 *
 * @param at - Which category, from zero.
 * @returns Its name.
 */
const categoryNameOf = (at: number): string => {
  const genre = GENRES[at % GENRES.length] ?? 'News';
  const region = REGIONS[Math.floor(at / GENRES.length) % REGIONS.length] ?? 'UK';
  const round = Math.floor(at / (REGIONS.length * GENRES.length));

  return round === 0 ? `${region} | ${genre}` : `${region} | ${genre} ${(round + 1).toString()}`;
};

/**
 * The live categories and channels a stand-in Xtream provider lists, the same every time for the
 * same counts, shaped the way real panels answer: ids as strings where they send strings, stream
 * ids that do not count up from one, and a few channels with no logo, a logo that is not there, or
 * no guide id, since real lists always have some. Channels in an Adult category are flagged as
 * adult, and every third channel keeps a few days of programmes to catch up on.
 *
 * @param channels - How many channels.
 * @param categories - How many categories they are spread over.
 * @param origin - Where the provider is, for its logo addresses.
 * @returns The categories and the channels.
 */
const fakeXtreamLineup = (
  channels: number,
  categories: number,
  origin: string,
): FakeXtreamLineup => {
  const listedCategories = Array.from({ length: categories }, (_, at) => ({
    category_id: (at + 1).toString(),
    category_name: categoryNameOf(at),
    parent_id: 0,
  }));
  const counted = new Map<number, number>();

  const streams = Array.from({ length: channels }, (_, at): FakeXtreamStream => {
    const number = at + 1;
    const category = at % categories;
    const inCategory = (counted.get(category) ?? 0) + 1;
    const name = `${categoryNameOf(category).replace(' | ', ' ')} ${inCategory.toString()}`;
    const streamId = FIRST_STREAM_ID + number * STREAM_ID_STEP;

    counted.set(category, inCategory);

    let icon = `${origin}/images/${streamId.toString()}.png`;

    if (number % 10 === 0) {
      icon = '';
    } else if (number % 13 === 0) {
      icon = `${origin}/images/gone-${streamId.toString()}.png`;
    }

    return {
      num: number,
      name,
      stream_type: 'live',
      stream_id: streamId,
      stream_icon: icon,
      epg_channel_id: number % 7 === 0 ? '' : `${name.toLowerCase().replaceAll(' ', '-')}.fake`,
      added: ADDED,
      is_adult: categoryNameOf(category).includes('| Adult') ? '1' : '0',
      category_id: (category + 1).toString(),
      category_ids: [category + 1],
      custom_sid: '',
      tv_archive: number % 3 === 1 ? 1 : 0,
      direct_source: '',
      tv_archive_duration: number % 3 === 1 ? ARCHIVE_DAYS : 0,
    };
  });

  return { categories: listedCategories, streams };
};

export type { FakeXtreamCategory, FakeXtreamLineup, FakeXtreamStream };

export { fakeXtreamLineup };
