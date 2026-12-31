import type { CountedKey } from "@ValenceI18n/CountedKey";
import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import { toListMessage } from "@ValenceI18n/toListMessage";
import type { NotificationPicture } from "@ValenceContracts/schemas/Notification";

type AddedItem = {
  id: string;
  title: string;
  seriesId: string | null;
  seriesTitle: string | null;
  albumId: string | null;
  albumTitle: string | null;
  seasonNumber?: number | null;
  episodeNumber?: number | null;
  releaseDate?: string | null;
};

type NewMediaSummary = {
  title: Message;
  body: Message;
  link: string | null;
  picture: NotificationPicture | null;
};

const NAMED_AT_MOST = 3;

/**
 * Joins a list of names the way somebody writing the sentence would — commas between, "and" before
 * the last — so a notification reads as English rather than as a list.
 *
 * @param names - The names to join.
 * @returns The names as a phrase.
 */
const inWords = ([first, ...others]: readonly [string, ...string[]]): Message => {
  const listed = toListMessage([first, ...others.slice(0, NAMED_AT_MOST - 1)]);
  const rest = others.length - (NAMED_AT_MOST - 1);

  return rest > 0 ? toMessage("common.list.andMore", { listed, count: rest }) : listed;
};

/**
 * Gathers the items that belong to something larger — the episodes of a programme, the songs of an
 * album — under that larger thing, counting how many of each arrived.
 *
 * @param items - The items that belong to something.
 * @param idOf - Which larger thing an item belongs to.
 * @param titleOf - What that larger thing is called.
 * @returns Each larger thing, by its identifier.
 */
const gather = (
  items: AddedItem[],
  idOf: (item: AddedItem) => string,
  titleOf: (item: AddedItem) => string,
): Map<string, { title: string; count: number }> => {
  const gathered = new Map<string, { title: string; count: number }>();

  for (const item of items) {
    const id = idOf(item);
    const held = gathered.get(id);

    gathered.set(id, { title: held?.title ?? titleOf(item), count: (held?.count ?? 0) + 1 });
  }

  return gathered;
};

/**
 * What a notice about new things is shown with: the programme of an episode, the album of a song, or
 * the film itself.
 *
 * @param item - The first thing the notice names, where there is one.
 * @returns The picture, or nothing.
 */
const pictureOf = (item: AddedItem | undefined): NotificationPicture | null =>
  item === undefined
    ? null
    : item.albumId === null
      ? { kind: "title", mediaId: item.id }
      : { kind: "album", albumId: item.albumId };

/**
 * Says how many of something there were, or nothing where there were none.
 *
 * @param count - How many.
 * @param key - The words for that many.
 * @returns The count in words, or nothing.
 */
const counted = (count: number, key: CountedKey): Message[] =>
  count === 0 ? [] : [toMessage(key, { count })];

/**
 * Turns everything imported in a window into the one thing worth saying about it — a film by name, or
 * a count and what most of it was. Somebody who has just scanned a drive should be told their
 * library grew, not told two hundred times that it did. Songs are counted as songs and named by
 * their albums, since an album is what somebody adds, not fifteen separate films.
 *
 * @param items Everything imported since the last digest.
 */
const summariseNewMedia = (items: AddedItem[]): NewMediaSummary | null => {
  if (items.length === 0) {
    return null;
  }

  const songs = items.filter((item) => item.albumId !== null);
  const films = items.filter((item) => item.seriesId === null && item.albumId === null);
  const episodes = items.filter((item) => item.seriesId !== null && item.albumId === null);

  const series = gather(
    episodes,
    (episode) => episode.seriesId ?? "",
    (episode) => episode.seriesTitle ?? episode.title,
  );

  const albums = gather(
    songs,
    (song) => song.albumId ?? "",
    (song) => song.albumTitle ?? song.title,
  );

  const programmes = [...series.values()];
  const records = [...albums.values()];

  const [firstName, ...otherNames] = [
    ...programmes.map((one) => one.title),
    ...records.map((one) => one.title),
    ...films.map((film) => film.title),
  ];

  const isAlone = (count: number) => count === items.length;
  const only = films.length === 1 && isAlone(1) ? films[0] : undefined;
  const onlySeries =
    programmes.length === 1 && isAlone(episodes.length) ? [...series.keys()][0] : undefined;
  const onlyAlbum =
    records.length === 1 && isAlone(songs.length) ? [...albums.keys()][0] : undefined;

  const [firstCount, ...otherCounts] = [
    ...counted(episodes.length, "common.count.episodes"),
    ...counted(films.length, "common.count.films"),
    ...counted(songs.length, "common.count.songs"),
  ];

  if (firstName === undefined || firstCount === undefined) {
    return null;
  }

  return {
    title: isAlone(songs.length)
      ? toMessage("server.notifications.summariseNewMedia.somethingNewToListenTo")
      : songs.length === 0
        ? toMessage("common.somethingNewToWatch")
        : toMessage("server.notifications.summariseNewMedia.somethingNew"),
    body: toMessage("server.notifications.digestBody", {
      counts: toListMessage([firstCount, ...otherCounts]),
      names: inWords([firstName, ...otherNames]),
    }),
    link:
      only !== undefined
        ? `/?item=${only.id}`
        : onlySeries !== undefined
          ? `/?show=${onlySeries}`
          : onlyAlbum === undefined
            ? null
            : `/audio?listen=album:${onlyAlbum}`,
    picture: pictureOf(episodes[0] ?? songs[0] ?? films[0]),
  };
};

export { summariseNewMedia };

export type { AddedItem, NewMediaSummary };
