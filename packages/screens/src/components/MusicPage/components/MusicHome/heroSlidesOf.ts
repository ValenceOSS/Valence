import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type { MusicAlbum } from "@ValenceContracts/schemas/Music";
import type { MusicMixSummary } from "@ValenceContracts/schemas/MusicMix";
import type { MusicFeatured } from "@ValenceScreens/components/MusicPage/components/MusicHome/components/MusicFeature/MusicFeature.types";

const MOST_SLIDES = 5;

type HeroSlideSources = {
  newest: readonly MusicAlbum[];
  played: readonly MusicAlbum[];
  released: readonly CatalogueTitle[];
  mixes: readonly MusicMixSummary[];
  eyebrows: {
    newest: string;
    recentlyPlayed: string;
    followedReleases: string;
    featuredMix: string;
  };
};

/**
 * The key a slide is told apart from the others by, so nothing leads twice.
 *
 * @param slide - The slide.
 * @returns Its key.
 */
const keyOf = (slide: MusicFeatured): string =>
  slide.kind === "album"
    ? `album:${slide.album.id}`
    : slide.kind === "mix"
      ? `mix:${slide.mix.id}`
      : `release:${slide.title.id}`;

/**
 * What the head of the music home turns through: what the profile chose to lead with first, then
 * the newest album in the library, a new record from an artist it follows, a mix made for it today
 * and the album it played last, each once, and no more than five in all.
 *
 * @param chosen - What the profile chose to lead with, or nothing where it chose no head at all.
 * @param sources - Where the rest come from, and the line each is introduced with.
 * @returns The slides, in the order they are shown.
 */
const heroSlidesOf = (
  chosen: MusicFeatured | null,
  { newest, played, released, mixes, eyebrows }: HeroSlideSources,
): MusicFeatured[] => {
  if (chosen === null) {
    return [];
  }

  const newestAlbum = newest[0];
  const release = released[0];
  const mix = mixes[0];
  const playedAlbum = played[0];
  const every: MusicFeatured[] = [
    chosen,
    ...(newestAlbum === undefined
      ? []
      : [{ kind: "album" as const, album: newestAlbum, eyebrow: eyebrows.newest }]),
    ...(release === undefined
      ? []
      : [{ kind: "release" as const, title: release, eyebrow: eyebrows.followedReleases }]),
    ...(mix === undefined ? [] : [{ kind: "mix" as const, mix, eyebrow: eyebrows.featuredMix }]),
    ...(playedAlbum === undefined
      ? []
      : [{ kind: "album" as const, album: playedAlbum, eyebrow: eyebrows.recentlyPlayed }]),
  ];

  return [...new Map(every.map((slide) => [keyOf(slide), slide])).values()].slice(0, MOST_SLIDES);
};

export { heroSlidesOf };
