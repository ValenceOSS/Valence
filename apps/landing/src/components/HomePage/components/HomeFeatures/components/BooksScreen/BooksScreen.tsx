import { Rail } from '@ValenceUI/Rail';
import { AskableBookTile } from '@ValenceScreens/components/RequestsPage/components/AskableBookTile/AskableBookTile';
import { nothing } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/nothing';
import { SHOWCASE_BOOKS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_BOOKS';

/**
 * The app's own book tiles on a rail, still, each with its Open Library cover.
 */
const BooksScreen = () => (
  <Rail title="Audiobooks" cards="library" sizesCards>
    {SHOWCASE_BOOKS.map((book) => (
      <AskableBookTile key={book.id} title={book} onAsk={nothing} />
    ))}
  </Rail>
);

BooksScreen.displayName = 'BooksScreen';

export { BooksScreen };
