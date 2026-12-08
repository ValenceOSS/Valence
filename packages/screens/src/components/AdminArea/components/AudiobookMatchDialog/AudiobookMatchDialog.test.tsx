import { act, screen, waitFor } from '@testing-library/react';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AudiobookMatchDialog } from './AudiobookMatchDialog';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';
import type * as Matching from '@ValenceClient/admin/fetchAudiobookMatching';

const search = vi.fn<typeof Matching.searchAudiobookMatches>();
const preview = vi.fn<typeof Matching.previewAudiobookMatch>();
const apply = vi.fn<typeof Matching.applyAudiobookMatch>();
const forget = vi.fn(() => Promise.resolve(null));

vi.mock('@ValenceClient/admin/fetchAudiobookMatching', () => ({
  searchAudiobookMatches: (...given: Parameters<typeof Matching.searchAudiobookMatches>) =>
    search(...given),
  previewAudiobookMatch: (...given: Parameters<typeof Matching.previewAudiobookMatch>) =>
    preview(...given),
  applyAudiobookMatch: (...given: Parameters<typeof Matching.applyAudiobookMatch>) =>
    apply(...given),
}));

vi.mock('@ValenceClient/admin/fetchCorrections', () => ({
  forgetBookCorrection: () => forget(),
}));

let hasHardcoverKey = false;

vi.mock('@ValenceClient/query/adminQueries', () => ({
  adminQueries: {
    overview: () => ({
      queryKey: ['admin', 'overview', hasHardcoverKey],
      queryFn: () => ({ settings: { hasHardcoverKey } }),
    }),
  },
}));

const BOOK: Book = {
  id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002',
  libraryId: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  title: 'Long Way Home',
  layout: 'audio',
  direction: 'leftToRight',
  year: null,
  overview: null,
  genres: null,
  authors: ['Ada Writer'],
  narrators: ['Sam Reader'],
  rating: null,
  hasCover: true,
  chapterCount: 2,
  addedAt: '2026-09-18T00:00:00.000Z',
  updatedAt: '2026-09-18T00:00:00.000Z',
};

const MATCH: AudiobookMatch = {
  source: 'audible',
  id: 'B000000001',
  asin: 'B000000001',
  title: 'The Long Way Home',
  subtitle: null,
  authors: ['Ada Writer'],
  narrators: ['Sam Reader'],
  series: null,
  year: 2020,
  runtimeSeconds: 36_000,
  language: null,
  publisher: null,
  coverUrl: null,
  isAbridged: false,
};

/**
 * Opens the dialog on a book, in a shell with a query cache.
 *
 * @param book - The book.
 * @param onMatched - Told it was matched.
 */
const open = (book: Book = BOOK, onMatched = vi.fn()) => {
  renderInAShell(<AudiobookMatchDialog book={book} onClose={vi.fn()} onMatched={onMatched} />);
};

beforeEach(() => {
  hasHardcoverKey = false;
  search.mockReset().mockResolvedValue({
    kind: 'answered',
    value: {
      matches: [MATCH],
      filesSeconds: 36_000,
      files: ['Dennis E. Taylor/Bobiverse/We Are Legion.m4b'],
      sources: ['audible'],
    },
  });
  preview.mockReset().mockResolvedValue({
    kind: 'answered',
    value: {
      match: MATCH,
      rows: [
        { field: 'title', current: 'Long Way Home', next: 'The Long Way Home' },
        { field: 'narrators', current: 'Sam Reader', next: 'Sam Reader' },
        { field: 'year', current: null, next: '2020' },
      ],
      chapterCount: 0,
    },
  });
  apply.mockReset().mockResolvedValue(null);
  forget.mockClear();
});

describe('AudiobookMatchDialog', () => {
  it('asks where to look first, greying out Hardcover where no key for it is set', async () => {
    open();

    expect(await screen.findByRole('button', { name: 'All sources' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Audible' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Hardcover' })).toBeDisabled();
    expect(
      screen.getByText('Needs a Hardcover key, set in Settings › Online services.'),
    ).toBeInTheDocument();
    expect(search).not.toHaveBeenCalled();
  });

  it('offers Hardcover where a key for it is set', async () => {
    hasHardcoverKey = true;
    open();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Hardcover' })).toBeEnabled();
    });
  });

  it('searches every catalogue under the book’s own title and author once all sources are chosen', async () => {
    const user = userEvent.setup();

    open();
    await user.click(await screen.findByRole('button', { name: 'All sources' }));

    expect(await screen.findByRole('button', { name: 'The Long Way Home' })).toBeInTheDocument();
    expect(search).toHaveBeenCalledWith(BOOK.id, {});
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
      'Long Way Home Ada Writer',
    );
    expect(screen.getByText('Searching every source')).toBeInTheDocument();
  });

  it('says how long the book’s files last and where they are above what was found', async () => {
    const user = userEvent.setup();

    open();
    await user.click(await screen.findByRole('button', { name: 'All sources' }));
    await screen.findByRole('button', { name: 'The Long Way Home' });

    expect(screen.getByText('Your files last 10 h')).toBeInTheDocument();
    expect(screen.getByText('Dennis E. Taylor/Bobiverse/We Are Legion.m4b')).toBeInTheDocument();
  });

  it('says where the book’s files are when nothing is found, so the search can be put right', async () => {
    const user = userEvent.setup();

    search.mockResolvedValue({
      kind: 'answered',
      value: {
        matches: [],
        filesSeconds: 36_000,
        files: ['Dennis E. Taylor/Bobiverse/We Are Legion.m4b'],
        sources: ['audible'],
      },
    });
    open();
    await user.click(await screen.findByRole('button', { name: 'All sources' }));

    expect(
      await screen.findByText('Dennis E. Taylor/Bobiverse/We Are Legion.m4b'),
    ).toBeInTheDocument();
    expect(screen.getByText('Your files last 10 h')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('searches only the catalogue chosen, and again by what is typed', async () => {
    const user = userEvent.setup();

    open();
    await user.click(await screen.findByRole('button', { name: 'Audible' }));
    await screen.findByRole('button', { name: 'The Long Way Home' });

    expect(search).toHaveBeenCalledWith(BOOK.id, { source: 'audible' });
    expect(screen.getByText('Searching Audible')).toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'Long Way Sam Reader');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(search).toHaveBeenLastCalledWith(BOOK.id, {
      source: 'audible',
      keywords: 'Long Way Sam Reader',
    });
  });

  it('shows only what the latest search found, however late an earlier one answers', async () => {
    const user = userEvent.setup();
    let answerFirst: (
      value: Awaited<ReturnType<typeof Matching.searchAudiobookMatches>>,
    ) => void = () => undefined;

    search
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answerFirst = resolve;
          }),
      )
      .mockResolvedValueOnce({
        kind: 'answered',
        value: {
          matches: [{ ...MATCH, id: 'B2', title: 'The Later Answer' }],
          filesSeconds: null,
          files: [],
          sources: ['audible'],
        },
      });

    open();
    await user.click(await screen.findByRole('button', { name: 'Audible' }));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(await screen.findByRole('button', { name: 'All sources' }));
    await screen.findByRole('button', { name: 'The Later Answer' });
    answerFirst({
      kind: 'answered',
      value: { matches: [MATCH], filesSeconds: null, files: [], sources: ['audible'] },
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByRole('button', { name: 'The Later Answer' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'The Long Way Home' })).not.toBeInTheDocument();
  });

  it('opens on the recordings found where to look is already chosen', async () => {
    renderInAShell(
      <AudiobookMatchDialog book={BOOK} onClose={vi.fn()} onMatched={vi.fn()} startsIn="all" />,
    );

    expect(await screen.findByRole('button', { name: 'The Long Way Home' })).toBeInTheDocument();
    expect(search).toHaveBeenCalledWith(BOOK.id, {});
    expect(screen.queryByRole('button', { name: 'All sources' })).not.toBeInTheDocument();
  });

  it('goes back from the search to where to look', async () => {
    const user = userEvent.setup();

    open();
    await user.click(await screen.findByRole('button', { name: 'Audible' }));
    await user.click(await screen.findByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('button', { name: 'All sources' })).toBeInTheDocument();
  });

  it('takes what differs from the recording chosen', async () => {
    const user = userEvent.setup();
    const onMatched = vi.fn();

    open(BOOK, onMatched);
    await user.click(await screen.findByRole('button', { name: 'All sources' }));
    await user.click(await screen.findByRole('button', { name: 'The Long Way Home' }));
    await user.click(await screen.findByRole('button', { name: 'Apply' }));

    await waitFor(() => {
      expect(apply).toHaveBeenCalledWith(BOOK.id, {
        source: 'audible',
        id: 'B000000001',
        fields: ['title', 'year'],
      });
    });
    expect(onMatched).toHaveBeenCalled();
  });

  it('goes back to the files’ own say for a book matched to a recording', async () => {
    const user = userEvent.setup();

    open({ ...BOOK, match: { state: 'matched', source: 'audible' } });
    await user.click(await screen.findByRole('button', { name: /Use metadata from files/ }));

    expect(forget).toHaveBeenCalled();
  });

  it('offers no way to unmatch a book only looked up in Open Library', async () => {
    open({ ...BOOK, match: { state: null, source: 'openlibrary' } });
    await screen.findByRole('button', { name: 'All sources' });

    expect(
      screen.queryByRole('button', { name: /Use metadata from files/ }),
    ).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobookMatchDialog.displayName).toBe('AudiobookMatchDialog');
  });
});
