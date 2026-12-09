import {
  MyRadioReadSchema,
  RadioBrowseSchema,
  RadioNowPlayingSchema,
  RadioStationReadSchema,
  RadioStationsReadSchema,
} from '@ValenceContracts/schemas/RadioStation';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import { withFrameQuery } from '@ValenceContracts/functions/withFrameQuery';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import type { PhotoFrame } from '@ValenceContracts/schemas/ViewerProfile';
import { say } from '@ValenceI18n/say';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import type {
  MyRadio,
  NewRadioStation,
  RadioBrowse,
  RadioIconScope,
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
const fetchMyRadio = (): Promise<MyRadio> => readFromServer('/api/radio/mine', MyRadioReadSchema);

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

  return (await readFromServer(`/api/radio/stations?${asked.toString()}`, RadioStationsReadSchema))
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
  const read = answer === null ? null : RadioStationReadSchema.safeParse(await answer.json());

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
  const read = answer === null ? null : RadioStationsReadSchema.safeParse(await answer.json());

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

/**
 * Where a station's icon is changed, for this profile or for everyone.
 *
 * @param key - The station.
 * @param scope - Who it is for.
 * @returns The address.
 */
const iconAddressOf = (key: string, scope: RadioIconScope): string =>
  `/api/radio/stations/${encodeURIComponent(key)}/icon?scope=${scope}`;

/**
 * Gives a station an icon drawn from an image address.
 *
 * @param key - The station.
 * @param url - The image's address.
 * @param scope - Whether it is for this profile alone or for everyone.
 * @returns Whether it was given.
 */
const giveStationIconAddress = async (
  key: string,
  url: string,
  scope: RadioIconScope,
): Promise<boolean> =>
  (await send(`/api/radio/stations/${encodeURIComponent(key)}/icon-address`, 'PUT', {
    url,
    scope,
  })) !== null;

/**
 * Gives a station an icon uploaded from a picture, framed as chosen.
 *
 * @param key - The station.
 * @param picture - The picture.
 * @param frame - Where it sits in its square, or nothing for its middle.
 * @param scope - Whether it is for this profile alone or for everyone.
 * @returns What went wrong, or nothing once it is given.
 */
const uploadStationIcon = async (
  key: string,
  picture: Blob,
  frame: PhotoFrame | null,
  scope: RadioIconScope,
): Promise<string | null> => {
  const response = await fetch(withFrameQuery(iconAddressOf(key, scope), frame), {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'content-type': picture.type },
    body: picture,
  }).catch(() => null);

  if (response === null) {
    return say('common.thatPictureCouldNotBeSent');
  }

  if (response.ok) {
    return null;
  }

  const said = RefusalSchema.safeParse(await response.json().catch(() => null));

  return said.success ? said.data.error : say('common.thatPictureCouldNotBeUsed');
};

/**
 * Puts a station's icon back to the logo it came with, for this profile or for everyone.
 *
 * @param key - The station.
 * @param scope - Whose icon is taken away.
 * @returns Whether it was put back.
 */
const resetStationIcon = async (key: string, scope: RadioIconScope): Promise<boolean> =>
  (await send(iconAddressOf(key, scope), 'DELETE')) !== null;

export type { RadioSearch };

export {
  addOwnStation,
  favouriteStation,
  fetchMyRadio,
  fetchRadioBrowse,
  fetchRadioNowPlaying,
  forgetStation,
  giveStationIconAddress,
  importStations,
  notePlayedStation,
  resetStationIcon,
  searchRadio,
  uploadStationIcon,
};
