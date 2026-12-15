import { Rail } from '@ValenceUI/Rail';
import { SkeletonTile } from './components/SkeletonTile/SkeletonTile';
import { say } from '@ValenceI18n/say';
import type { SearchSkeletonsProps, SkeletonKind } from './SearchSkeletons.types';

const TILES = Array.from({ length: 12 }, (_, index) => index);

const LOOKS: Record<
  SkeletonKind,
  { title: string; cards: 'library' | 'large' | 'portrait'; cover: string; isRound?: boolean }
> = {
  films: { title: say('common.films'), cards: 'library', cover: 'aspect-[2/3] w-full' },
  shows: { title: say('common.shows'), cards: 'library', cover: 'aspect-[2/3] w-full' },
  books: { title: say('common.books'), cards: 'library', cover: 'aspect-[2/3] w-full' },
  audiobooks: {
    title: say('screens.adminArea.cataloguePanel.audiobooks'),
    cards: 'large',
    cover: 'aspect-square w-full',
  },
  artists: {
    title: say('common.artists'),
    cards: 'library',
    cover: 'aspect-square w-full',
    isRound: true,
  },
  albums: { title: say('common.albums'), cards: 'library', cover: 'aspect-square w-full' },
  people: {
    title: say('common.people'),
    cards: 'portrait',
    cover: 'aspect-square w-full',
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
  <div role="status" aria-label={say('common.searching')} className="flex flex-col gap-8">
    {kinds.map((kind) => {
      const look = LOOKS[kind];

      return (
        <Rail
          key={kind}
          title={titles?.[kind] ?? look.title}
          sizesCards
          cards={look.cards}
          className="pointer-events-none -mx-[var(--rail-lane)]"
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

SearchSkeletons.displayName = 'SearchSkeletons';

export { SearchSkeletons };
