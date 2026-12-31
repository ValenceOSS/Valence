import { z } from "zod";
import { ReleaseTypeSchema } from "@ValenceContracts/schemas/MediaRequest";
import { nameKey } from "@ValenceServer/music/nameKey";
import { webAlbumTitleKey } from "@ValenceServer/music/web/webAlbumTitleKey";
import { appleArtworkAt } from "@ValenceServer/music/web/appleArtworkAt";
import { appleEditionRank } from "@ValenceServer/music/web/appleEditionRank";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const RELEASES_AT_ONCE = 40;

const BARCODES_AT_ONCE = 50;

const COVER_EDGE = 1200;

const MARKED = /\s+-\s+(?:EP|Single)\s*$/iu;

const ReleasesSchema = z.object({
  releases: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().catch(""),
        barcode: z.string().nullable().catch(null),
        "artist-credit": z.array(z.object({ name: z.string().catch("") })).catch([]),
        "release-group": z
          .object({ "primary-type": z.string().nullable().catch(null) })
          .nullable()
          .catch(null),
      }),
    )
    .catch([]),
});

const CollectionsSchema = z.object({
  results: z
    .array(
      z.object({
        wrapperType: z.string().catch(""),
        collectionName: z.string().catch(""),
        artistName: z.string().catch(""),
        artworkUrl100: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});

/**
 * Splits a list into runs of at most so many.
 *
 * @param items - The list.
 * @param size - How many a run holds.
 * @returns The runs, in order.
 */
const runsOf = <Item>(items: readonly Item[], size: number): Item[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_unused, at) =>
    items.slice(at * size, at * size + size),
  );

/**
 * Finds the Apple Music covers of many exact releases in two requests rather than a search each:
 * MusicBrainz is asked for all their barcodes at once, and Apple for all those barcodes at once.
 * Apple does not say which barcode brought which album, so every album it answered is weighed for
 * every release: only one called what the release is called, by the artist it credits, marked as
 * the same kind of release (an album, a single or an EP) and then named exactly the same; where two
 * such albums with different covers fit as well as each other, as an album and a single of one
 * name might, the release is left to be found on its own rather than given a cover that may be
 * the other's.
 *
 * @param web - The way out to the web.
 * @param releases - The releases, by their MusicBrainz id.
 * @returns Where each release's cover is, by its MusicBrainz id, for those Apple has.
 */
const findReleaseCoversByBarcode = async (
  web: Pick<MusicWeb, "json">,
  releases: readonly string[],
): Promise<Map<string, string>> => {
  const asked = [...new Set(releases)].filter((id) => /^[0-9a-f-]{36}$/u.test(id));
  const described = (
    await Promise.all(
      runsOf(asked, RELEASES_AT_ONCE).map(async (run) => {
        const query = run.map((id) => `reid:${id}`).join(" OR ");
        const read = ReleasesSchema.safeParse(
          await web.json(
            `https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(query)}&limit=100&fmt=json`,
          ),
        );

        return read.success ? read.data.releases : [];
      }),
    )
  ).flat();
  const barcoded = described.filter(
    (release) => release.barcode !== null && /^\d{8,14}$/u.test(release.barcode),
  );
  const collections = (
    await Promise.all(
      runsOf([...new Set(barcoded.map((release) => release.barcode))], BARCODES_AT_ONCE).map(
        async (run) => {
          const read = CollectionsSchema.safeParse(
            await web.json(`https://itunes.apple.com/lookup?upc=${run.join(",")}`),
          );

          return read.success
            ? read.data.results.filter((one) => one.wrapperType === "collection")
            : [];
        },
      ),
    )
  ).flat();
  const covers = new Map<string, string>();

  for (const release of barcoded) {
    const title = webAlbumTitleKey(release.title);
    const artists = new Set(release["artist-credit"].map((credit) => nameKey(credit.name)));
    const typed = ReleaseTypeSchema.safeParse(
      release["release-group"]?.["primary-type"]?.toLowerCase(),
    );
    const type = typed.success ? typed.data : null;
    const fitOf = (name: string) =>
      appleEditionRank(name, type) * 2 +
      (nameKey(name.replace(MARKED, "")) === nameKey(release.title) ? 0 : 1);
    const ranked = collections
      .flatMap((one) =>
        one.artworkUrl100 !== null &&
        webAlbumTitleKey(one.collectionName) === title &&
        artists.has(nameKey(one.artistName))
          ? [{ artwork: one.artworkUrl100, fit: fitOf(one.collectionName) }]
          : [],
      )
      .toSorted((one, other) => one.fit - other.fit);
    const [best] = ranked;
    const isSure =
      best !== undefined &&
      !ranked.some((one) => one.fit === best.fit && one.artwork !== best.artwork);

    if (best !== undefined && isSure) {
      covers.set(release.id, appleArtworkAt(best.artwork, COVER_EDGE));
    }
  }

  return covers;
};

export { findReleaseCoversByBarcode };
