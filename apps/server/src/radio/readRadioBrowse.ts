import { z } from 'zod';
import type { RadioBrowse } from '@ValenceContracts/schemas/RadioStation';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const DIRECTORY = 'https://de1.api.radio-browser.info/json';

const TAGS = 60;

const COUNTRIES = 120;

const TagsSchema = z.array(z.object({ name: z.string() }).nullable().catch(null)).catch([]);

const CountriesSchema = z
  .array(z.object({ name: z.string(), iso_3166_1: z.string() }).nullable().catch(null))
  .catch([]);

/**
 * Reads what radio can be browsed by from Radio Browser: the genres most stations are tagged with
 * and the countries with the most stations, each most first.
 *
 * @param web - The way out to the web.
 * @returns The genres and countries.
 */
const readRadioBrowse = async (web: MusicWeb): Promise<RadioBrowse> => {
  const [tags, countries] = await Promise.all([
    web.json(
      `${DIRECTORY}/tags?order=stationcount&reverse=true&hidebroken=true&limit=${TAGS.toString()}`,
    ),
    web.json(
      `${DIRECTORY}/countries?order=stationcount&reverse=true&hidebroken=true&limit=${COUNTRIES.toString()}`,
    ),
  ]);

  return {
    tags: TagsSchema.parse(tags).flatMap((tag) => (tag === null ? [] : [tag.name])),
    countries: CountriesSchema.parse(countries).flatMap((country) =>
      country === null || country.iso_3166_1 === ''
        ? []
        : [{ code: country.iso_3166_1, name: country.name }],
    ),
  };
};

export { readRadioBrowse };
