import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { SkeletonTile } from "@ValenceScreens/components/SearchArea/components/SearchSkeletons/components/SkeletonTile/SkeletonTile";
import { t } from "@ValenceI18n/t";
import type {
  SearchSkeletonsProps,
  SkeletonKind,
} from "@ValenceScreens/components/SearchArea/components/SearchSkeletons/SearchSkeletons.types";

const TILES = Array.from({ length: 12 }, (_, index) => index);

const LOOKS: Record<
  SkeletonKind,
  { title: string; cards: "poster" | "wide" | "person"; cover: string; isRound?: boolean }
> = {
  films: { title: t("common.films"), cards: "poster", cover: "aspect-[2/3] w-full" },
  shows: { title: t("common.shows"), cards: "poster", cover: "aspect-[2/3] w-full" },
  books: { title: t("common.books"), cards: "poster", cover: "aspect-[2/3] w-full" },
  audiobooks: {
    title: t("screens.adminArea.cataloguePanel.audiobooks"),
    cards: "wide",
    cover: "aspect-square w-full",
  },
  artists: {
    title: t("common.artists"),
    cards: "poster",
    cover: "aspect-square w-full",
    isRound: true,
  },
  albums: { title: t("common.albums"), cards: "poster", cover: "aspect-square w-full" },
  people: {
    title: t("common.people"),
    cards: "person",
    cover: "aspect-square w-full",
    isRound: true,
  },
};

/**
 * Holds the shape of each kind of search result while it is still being found: a row under the
 * kind's own title, its covers the size and shape of the cards that will stand there — posters for
 * films, shows and books, square sleeves for audiobooks and albums, circles for artists and people —
 * so the page neither sits empty nor jumps when they arrive.
 *
 * @param kinds - Which kinds of result are on their way, in the order they will stand.
 * @param titles - A title for a kind where the row it stands for is headed otherwise, such as films
 *   that are headed as movies.
 */
const SearchSkeletons = ({ kinds, titles }: SearchSkeletonsProps) => (
  <div role="status" aria-label={t("common.searching")} className="flex flex-col gap-8">
    {kinds.map((kind) => {
      const look = LOOKS[kind];

      return (
        <Rail
          key={kind}
          title={titles?.[kind] ?? look.title}
          cards={look.cards}
          className="pointer-events-none"
        >
          {TILES.map((tile) => (
            <SkeletonTile
              key={tile}
              cover={look.cover}
              {...(look.isRound === true ? { isRound: true } : {})}
            />
          ))}
        </Rail>
      );
    })}
  </div>
);

SearchSkeletons.displayName = "SearchSkeletons";

export { SearchSkeletons };
