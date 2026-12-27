import { partOfItem } from '@ValenceClient/requests/partOfItem';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { ShowDetail } from '@ValenceContracts/schemas/Show';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { TitleEpisode, TitleSeason } from '@ValenceClient/requests/seasonsOfTitle';

/**
 * The file holding an episode, in a file of one episode or of several.
 *
 * @param files - The season's files.
 * @param episode - The episode's number in the season.
 * @returns The file, or nothing where the library does not hold it.
 */
const fileOf = (files: readonly MediaSummary[], episode: number): MediaSummary | undefined =>
  files.find(
    (file) =>
      file.episodeNumber !== null &&
      file.episodeNumber !== undefined &&
      episode >= file.episodeNumber &&
      episode <= (file.episodeNumberEnd ?? file.episodeNumber),
  );

type Requesting = { request: Pick<MediaRequest, 'approval' | 'items'> | null };

/**
 * Where an episode the library does not hold stands: as the request for it says, where requests are
 * on, and otherwise only that it is missing or not out yet.
 *
 * @param requesting - The request for the programme, or nothing where requests are off or say
 *   nothing of its season.
 * @param season - The episode's season.
 * @param episode - Its number in the season.
 * @param isOut - Whether it has aired.
 * @returns Where it stands, and what is wrong with it where something is.
 */
const standingOf = (
  requesting: Requesting | null,
  season: number,
  episode: number,
  isOut: boolean,
): Pick<TitleEpisode, 'part' | 'problem'> => {
  const request = requesting?.request ?? null;
  const item = request?.items.find((one) => one.season === season && one.episode === episode);

  if (request === null || item === undefined) {
    return {
      part: isOut ? (requesting === null ? 'absent' : 'notAsked') : 'waiting',
      problem: null,
    };
  }

  const part = partOfItem(item, request.approval);

  return { part: part === 'library' ? 'absent' : part, problem: item.problem?.message ?? null };
};

/**
 * Every season of a programme as Media's title page lists it, specials first: each episode the
 * catalogue lists or the library holds, with its title, when it aired, whether it is here, and
 * where it stands if not, and its file where there is one. A season matched to another show says
 * nothing of the request, whose episodes are the programme's own, and nor does a programme whose
 * files follow another of the catalogue's orders, whose numbers are not the request's.
 *
 * @param show - The programme, with its files and the catalogue's record of it.
 * @param paths - Where each file is, by its item.
 * @param today - Today, as YYYY-MM-DD, against which an episode is not out yet.
 * @param requesting - The request for it where requests are on, or nothing where they are off.
 * @returns The seasons.
 */
const seasonsOfShow = (
  show: ShowDetail,
  paths: Readonly<Record<string, string>>,
  today: string,
  requesting: Requesting | null = null,
): TitleSeason[] => {
  const shape = show.shape ?? [];
  const numbers = new Set<number>([
    ...shape.map((one) => one.seasonNumber),
    ...show.seasons.flatMap((one) => (one.seasonNumber === null ? [] : [one.seasonNumber])),
  ]);

  return [...numbers]
    .sort((left, right) => left - right)
    .map((season): TitleSeason => {
      const listed = shape.find((one) => one.seasonNumber === season);
      const files = show.seasons.find((one) => one.seasonNumber === season)?.episodes ?? [];
      const count = Math.max(
        listed?.episodeCount ?? 0,
        ...(listed?.episodes ?? []).map((one) => one.episodeNumber),
        ...files.map((file) => file.episodeNumberEnd ?? file.episodeNumber ?? 0),
        0,
      );
      const episodes = Array.from({ length: count }, (_, at): TitleEpisode => {
        const episode = at + 1;
        const file = fileOf(files, episode);
        const catalogued = listed?.episodes.find((one) => one.episodeNumber === episode);
        const airDate = catalogued?.airDate ?? file?.releaseDate ?? null;

        return {
          episode,
          title: (file?.episodeNumber === episode ? file.title : null) ?? catalogued?.title ?? '',
          airDate,
          ...(file === undefined
            ? standingOf(
                show.isInAnotherOrder === true || listed?.isFromAnotherShow === true
                  ? null
                  : requesting,
                season,
                episode,
                airDate === null || airDate <= today,
              )
            : { part: 'library', problem: null }),
          path: file === undefined ? null : (paths[file.id] ?? null),
          itemId: null,
          mediaId: file?.id ?? null,
        };
      });

      return {
        season,
        name: listed?.name ?? null,
        episodes,
        isAsked: false,
        isFollowed: false,
      };
    });
};

export { seasonsOfShow };
