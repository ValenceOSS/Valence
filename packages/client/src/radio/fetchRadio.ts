import {
  MyRadioSchema,
  RadioBrowseSchema,
  RadioNowPlayingSchema,
  RadioStationSchema,
  RadioStationsSchema,
} from '@ValenceContracts/schemas/RadioStation';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import type {
  MyRadio,
  NewRadioStation,
  RadioBrowse,
  RadioStation,
} from '@ValenceContracts/schemas/RadioStation';

type RadioSearch = {
  query?: string;
  country?: string;
  tag?: string;
  order?: 'clickcount' | 'votes' | 'trend';
};

/**
 * Sends something to the radio routes.
 *
 * @param path - Where.
 * @param method - How.
 * @param body - What, if anything.
 * @returns The answer, or null where the server could not be reached or refused.
 */
const send = async (path: string, method: 'POST' | 'PUT' | 'DELETE', body?: JsonValue) => {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }).catch(() => null);

  return response !== null && response.ok ? response : null;
};

/**
 * The stations this profile favourited, played lately and added itself.
 *
 * @returns The stations.
 */
const fetchMyRadio = (): Promise<MyRadio> => readFromServer('/api/radio/mine', MyRadioSchema);

/**
 * Searches the open directory of radio stations.
 *
 * @param search - What to look for.
 * @returns The stations found.
 */
const searchRadio = async (search: RadioSearch): Promise<RadioStation[]> => {
  const asked = new URLSearchParams();

  for (const [key, value] of Object.entries(search)) {
    if (typeof value === 'string' && value !== '') {
      asked.set(key, value);
    }
  }

  return (await readFromServer(`/api/radio/stations?${asked.toString()}`, RadioStationsSchema))
    .stations;
};

/**
 * The genres and countries radio can be browsed by.
 *
 * @returns The genres and countries.
 */
const fetchRadioBrowse = (): Promise<RadioBrowse> =>
  readFromServer('/api/radio/browse', RadioBrowseSchema);

/**
 * What a station playing through the server says is on.
 *
 * @param streamUrl - The station's address.
 * @returns What is on, if the station says.
 */
const fetchRadioNowPlaying = async (streamUrl: string): Promise<string | null> =>
  (
    await readFromServer(
      `/api/radio/now?${new URLSearchParams({ url: streamUrl }).toString()}`,
      RadioNowPlayingSchema,
    )
  ).title;

/**
 * Favourites a station, or stops.
 *
 * @param station - The station.
 * @param isFavourite - Whether it is a favourite now.
 * @returns Whether it was saved.
 */
const favouriteStation = async (station: RadioStation, isFavourite: boolean): Promise<boolean> =>
  (await send('/api/radio/favourites', 'PUT', { station, isFavourite })) !== null;

/**
 * Notes a station as played just now, for the recently played.
 *
 * @param station - The station.
 */
const notePlayedStation = async (station: RadioStation): Promise<void> => {
  await send('/api/radio/played', 'POST', station);
};

/**
 * Adds a station of this profile's own by its address.
 *
 * @param station - The station's name, address, and any picture and genres.
 * @returns The station as added, or null where it could not be.
 */
const addOwnStation = async (station: NewRadioStation): Promise<RadioStation | null> => {
  const answer = await send('/api/radio/own', 'POST', {
    name: station.name,
    streamUrl: station.streamUrl,
    logoUrl: station.logoUrl ?? null,
    tags: station.tags ?? [],
  });
  const read = answer === null ? null : RadioStationSchema.safeParse(await answer.json());

  return read?.success === true ? read.data : null;
};

/**
 * Adds the stations of an M3U or PLS file as this profile's own.
 *
 * @param text - The file.
 * @returns How many were added, or null where none could be.
 */
const importStations = async (text: string): Promise<number | null> => {
  const answer = await send('/api/radio/own/import', 'POST', { text });
  const read = answer === null ? null : RadioStationsSchema.safeParse(await answer.json());

  return read?.success === true ? read.data.stations.length : null;
};

/**
 * Forgets a station this profile kept.
 *
 * @param key - The station.
 * @returns Whether it was forgotten.
 */
const forgetStation = async (key: string): Promise<boolean> =>
  (await send(`/api/radio/stations/${encodeURIComponent(key)}`, 'DELETE')) !== null;

export type { RadioSearch };

export {
  addOwnStation,
  favouriteStation,
  fetchMyRadio,
  fetchRadioBrowse,
  fetchRadioNowPlaying,
  forgetStation,
  importStations,
  notePlayedStation,
  searchRadio,
};
