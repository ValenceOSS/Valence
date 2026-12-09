import { z } from 'zod';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const DIRECTORY = 'https://de1.api.radio-browser.info/json';

const FoundSchema = z.array(
  z
    .object({
      stationuuid: z.string(),
      name: z.string(),
      url_resolved: z.string().catch(''),
      favicon: z.string().catch(''),
      country: z.string().catch(''),
      tags: z.string().catch(''),
      codec: z.string().catch(''),
      bitrate: z.number().int().catch(0),
    })
    .nullable()
    .catch(null),
);

type RadioSearch = {
  name?: string;
  countryCode?: string;
  tag?: string;
  order: 'clickcount' | 'votes' | 'trend';
  limit: number;
  offset?: number;
};

/**
 * Searches Radio Browser, the open directory of radio stations run by its community, which needs no
 * key: by name, country or genre, most listened to first, leaving out stations it knows are
 * broken and any without an address to play.
 *
 * @param web - The way out to the web.
 * @param search - What to look for, how to order it and how many to read.
 * @returns The stations found, none of them yet anybody's favourite.
 */
const readRadioBrowser = async (web: MusicWeb, search: RadioSearch): Promise<RadioStation[]> => {
  const asked = new URLSearchParams({
    hidebroken: 'true',
    order: search.order,
    reverse: 'true',
    limit: search.limit.toString(),
    offset: (search.offset ?? 0).toString(),
    ...(search.name === undefined || search.name === '' ? {} : { name: search.name }),
    ...(search.countryCode === undefined ? {} : { countrycode: search.countryCode }),
    ...(search.tag === undefined ? {} : { tag: search.tag, tagExact: 'false' }),
  });
  const read = FoundSchema.safeParse(
    await web.json(`${DIRECTORY}/stations/search?${asked.toString()}`),
  );

  return read.success
    ? read.data.flatMap((one) =>
        one === null || one.url_resolved === ''
          ? []
          : [
              {
                key: `rb:${one.stationuuid}`,
                name: one.name.trim(),
                streamUrl: one.url_resolved,
                logoUrl: one.favicon === '' ? null : one.favicon,
                defaultLogoUrl: null,
                iconScope: null,
                country: one.country === '' ? null : one.country,
                tags: one.tags
                  .split(',')
                  .map((tag) => tag.trim())
                  .filter((tag) => tag !== ''),
                codec: one.codec === '' ? null : one.codec,
                bitrate: one.bitrate > 0 ? one.bitrate : null,
                isFavourite: false,
                isOwn: false,
                playedAt: null,
              },
            ],
      )
    : [];
};

export type { RadioSearch };

export { readRadioBrowser };
