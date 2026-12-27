import { basename } from 'node:path';
import type { FiledOrigin } from '@ValenceContracts/schemas/MediaOrigin';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { HeldSeasonMatch } from '@ValenceServer/requests/seasonMatches/HeldSeasonMatch';

type OutlivedSeasonMatchesOptions = {
  matches: readonly HeldSeasonMatch[];
  requests: readonly Pick<MediaRequest, 'kind' | 'tmdbId' | 'items'>[];
  originsOf: (paths: readonly string[]) => Promise<Readonly<Record<string, FiledOrigin>>>;
};

/**
 * Finds the seasons matched to another show whose files have all been replaced since by a request
 * for the show itself, so they are its own episodes and the match says something untrue of them. A
 * season with any file a request did not fetch after it was matched keeps its match.
 *
 * @param matches - The matched seasons with files here.
 * @param requests - Every request.
 * @param originsOf - Says how the requests service filed some files, by the paths it knows them by.
 * @returns One file of each season whose match no longer holds.
 */
const outlivedSeasonMatches = async ({
  matches,
  requests,
  originsOf,
}: OutlivedSeasonMatchesOptions): Promise<string[]> => {
  const replaced = matches.flatMap((match) => {
    const items = requests
      .filter((one) => one.kind === 'series' && one.tmdbId?.toString() === match.showId)
      .flatMap((one) => one.items)
      .filter((item) => item.season === match.season);
    const filed = match.files.map(
      (file) =>
        items.find(
          (item) =>
            item.filePath !== null &&
            item.episode === file.episode &&
            basename(item.filePath) === basename(file.path),
        )?.filePath ?? null,
    );
    const paths = filed.flatMap((path) => path ?? []);
    const [first] = match.files;

    return first === undefined || paths.length < match.files.length
      ? []
      : [{ mediaId: first.mediaId, setAt: match.setAt, paths }];
  });

  if (replaced.length === 0) {
    return [];
  }

  const origins = await originsOf([...new Set(replaced.flatMap((one) => one.paths))]);

  return replaced.flatMap(({ mediaId, setAt, paths }) =>
    paths.every((path) => {
      const sentAt = origins[path]?.sentAt ?? null;

      return sentAt !== null && new Date(sentAt) > setAt;
    })
      ? [mediaId]
      : [],
  );
};

export { outlivedSeasonMatches };
