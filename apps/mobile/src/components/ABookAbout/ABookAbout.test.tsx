import { render, within } from '@testing-library/react-native';
import { Text } from 'react-native';
import { fetchBookDetails } from '@ValenceClient/books/fetchBookDetails';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { say } from '@ValenceI18n/say';
import { ABookAbout } from './ABookAbout';

jest.mock('@ValenceClient/books/fetchBookDetails', () => ({ fetchBookDetails: jest.fn() }));

const RATED = say('screens.bookDialog.ratingOutOfFive', { rating: '4.5' });

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchBookDetails).mockReset();
  jest.mocked(fetchBookDetails).mockResolvedValue({
    source: 'audible',
    openLibraryId: null,
    overview: 'A long way.',
    subjects: [],
    firstPublished: null,
    pages: null,
    publishers: [],
    languages: [],
    editions: null,
    rating: { average: 4.5, count: 10 },
    readers: null,
    author: null,
    byAuthor: [],
    alike: [],
  });
});

describe('ABookAbout', () => {
  it('says how readers rated it and where that is from', async () => {
    const drawn = await render(
      <ABookAbout bookId="b1" title="Book one" author={null} overview={null} />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText(RATED)).toBeTruthy();
    expect(drawn.getByText(say('screens.bookDialog.fromAudible'))).toBeTruthy();
  });

  it('draws somebody’s own stars beside what everybody else gave it', async () => {
    const drawn = await render(
      <ABookAbout
        bookId="b1"
        title="Book one"
        author={null}
        overview={null}
        rating={<Text>Own stars</Text>}
      />,
      { wrapper: CacheScope },
    );
    const row = (await drawn.findByText(RATED)).parent?.parent ?? null;

    expect(row === null ? [] : within(row).queryAllByText('Own stars')).toHaveLength(1);
  });

  it('draws somebody’s own stars where nothing else is known of it', async () => {
    jest.mocked(fetchBookDetails).mockResolvedValue(null);
    const drawn = await render(
      <ABookAbout
        bookId="b1"
        title="Book one"
        author={null}
        overview={null}
        rating={<Text>Own stars</Text>}
      />,
      { wrapper: CacheScope },
    );

    expect(
      await drawn.findByText(say('screens.bookDialog.nothingIsWrittenAboutThisBook')),
    ).toBeTruthy();
    expect(drawn.queryByText(RATED)).toBeNull();
    expect(drawn.getByText('Own stars')).toBeTruthy();
  });
});
