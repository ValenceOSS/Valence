import { screen, waitFor } from '@testing-library/react';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { shellContext } from '@ValenceClient/shell/shellContext';
import { aShell } from '@ValenceClient/testing/aShell';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AudiobookAutoMatchDialog } from './AudiobookAutoMatchDialog';
import type { AudiobookMatch } from '@ValenceContracts/schemas/AudiobookMatch';
import type { Book } from '@ValenceContracts/schemas/Book';
import type * as Matching from '@ValenceClient/admin/fetchAudiobookMatching';

const autoMatch = vi.fn<typeof Matching.autoMatchAudiobook>();
const apply = vi.fn<typeof Matching.applyAudiobookMatch>(() => Promise.resolve(null));

const CANDIDATE: AudiobookMatch = {
  source: 'audible',
  id: 'B9',
  asin: 'B9',
  title: 'Second, Read Aloud',
  subtitle: null,
  authors: [],
  narrators: ['Sam Reader'],
  series: null,
  year: null,
  runtimeSeconds: 36_000,
  language: null,
  publisher: null,
  coverUrl: null,
  isAbridged: false,
};

vi.mock('@ValenceClient/admin/fetchAudiobookMatching', () => ({
  autoMatchAudiobook: (bookId: string) => autoMatch(bookId),
  searchAudiobookMatches: () =>
    Promise.resolve({ kind: 'answered', value: { matches: [], filesSeconds: null, sources: [] } }),
  previewAudiobookMatch: vi.fn(),
  applyAudiobookMatch: (...given: Parameters<typeof Matching.applyAudiobookMatch>) =>
    apply(...given),
}));

/**
 * An audiobook to match.
 *
 * @param id - Its id.
 * @param title - Its title.
 * @returns It.
 */
const aBook = (id: string, title: string): Book => ({
  id,
  libraryId: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  title,
  layout: 'audio',
  direction: 'leftToRight',
  year: null,
  overview: null,
  genres: null,
  authors: null,
  rating: null,
  hasCover: false,
  chapterCount: 1,
  addedAt: '2026-09-18T00:00:00.000Z',
  updatedAt: '2026-09-18T00:00:00.000Z',
});

vi.mock('@ValenceClient/query/adminQueries', () => ({
  adminQueries: {
    overview: () => ({
      queryKey: ['admin', 'overview'],
      queryFn: () => ({ settings: { hasHardcoverKey: false } }),
    }),
  },
}));

const BOOKS = [aBook('a', 'First'), aBook('b', 'Second'), aBook('c', 'Third')];

describe('AudiobookAutoMatchDialog', () => {
  it('matches each in turn, saying how each went and how many of each', async () => {
    const user = userEvent.setup();
    const onMatched = vi.fn();

    autoMatch
      .mockResolvedValueOnce({
        kind: 'answered',
        value: {
          outcome: 'matched',
          match: {
            source: 'audible',
            id: 'B1',
            asin: 'B1',
            title: 'First, the Recording',
            subtitle: null,
            authors: [],
            narrators: [],
            series: null,
            year: null,
            runtimeSeconds: null,
            language: null,
            publisher: null,
            coverUrl: null,
            isAbridged: false,
          },
          score: 99,
          candidates: [],
          filesSeconds: null,
          files: [],
        },
      })
      .mockResolvedValueOnce({
        kind: 'answered',
        value: {
          outcome: 'review',
          match: null,
          score: 70,
          candidates: [CANDIDATE],
          filesSeconds: 36_000,
          files: [],
        },
      })
      .mockResolvedValueOnce({
        kind: 'answered',
        value: {
          outcome: 'none',
          match: null,
          score: null,
          candidates: [],
          filesSeconds: null,
          files: [],
        },
      });

    renderInAShell(
      <AudiobookAutoMatchDialog books={BOOKS} onClose={vi.fn()} onMatched={onMatched} />,
    );
    expect(screen.queryByText('Waiting')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Match 3 audiobooks' }));

    expect(await screen.findByRole('button', { name: 'Not found 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Matched 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Needs a look 1' })).toBeInTheDocument();
    expect(screen.getByText('3 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fix match for Second' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review the rest one by one' })).toBeInTheDocument();
    expect(onMatched).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Needs a look 1' }));

    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.queryByText('First')).not.toBeInTheDocument();
    expect(screen.queryByText('Third')).not.toBeInTheDocument();
  });

  it('reviews those left in place, matching the recording picked and skipping on', async () => {
    const user = userEvent.setup();
    const onMatched = vi.fn();

    autoMatch
      .mockReset()
      .mockResolvedValueOnce({
        kind: 'answered',
        value: {
          outcome: 'none',
          match: null,
          score: null,
          candidates: [],
          filesSeconds: null,
          files: [],
        },
      })
      .mockResolvedValueOnce({
        kind: 'answered',
        value: {
          outcome: 'review',
          match: null,
          score: 70,
          candidates: [CANDIDATE],
          filesSeconds: 36_000,
          files: [],
        },
      })
      .mockResolvedValueOnce({
        kind: 'answered',
        value: {
          outcome: 'none',
          match: null,
          score: null,
          candidates: [],
          filesSeconds: null,
          files: [],
        },
      });
    renderInAShell(
      <AudiobookAutoMatchDialog books={BOOKS} onClose={vi.fn()} onMatched={onMatched} />,
    );
    await user.click(screen.getByRole('button', { name: 'Match 3 audiobooks' }));
    await user.click(await screen.findByRole('button', { name: 'Review the rest one by one' }));

    expect(await screen.findByText('1 of 3')).toBeInTheDocument();
    expect(
      screen.getByText('Nothing was found for this one. Search for it, or skip it for now.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Skip' }));
    await user.click(await screen.findByRole('button', { name: 'Second, Read Aloud' }));

    expect(apply).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({ source: 'audible', id: 'B9' }),
    );
    expect(await screen.findByText('3 of 3')).toBeInTheDocument();
    expect(onMatched).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Back to the list' }));

    expect(await screen.findByRole('button', { name: 'Matched 1' })).toBeInTheDocument();
  });

  it('matches only the audiobooks left switched on', async () => {
    const user = userEvent.setup();

    autoMatch.mockReset().mockResolvedValue({
      kind: 'answered',
      value: {
        outcome: 'none',
        match: null,
        score: null,
        candidates: [],
        filesSeconds: null,
        files: [],
      },
    });
    renderInAShell(
      <AudiobookAutoMatchDialog books={BOOKS} onClose={vi.fn()} onMatched={vi.fn()} />,
    );

    await user.click(screen.getByRole('switch', { name: 'Select all' }));

    expect(screen.getByRole('button', { name: 'Match 0 audiobooks' })).toBeDisabled();

    await user.click(screen.getByRole('switch', { name: 'First' }));
    await user.click(screen.getByRole('switch', { name: 'Third' }));

    expect(screen.getByText('2 selected')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Select all' })).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Match 2 audiobooks' }));

    expect(
      await screen.findByRole('button', { name: 'Review the rest one by one' }),
    ).toBeInTheDocument();
    expect(autoMatch.mock.calls.map(([bookId]) => bookId)).toEqual(['a', 'c']);

    await user.click(screen.getByRole('switch', { name: 'Second' }));

    expect(screen.getByRole('button', { name: 'Match 1 audiobook' })).toBeEnabled();
  });

  it('stops after the one it is looking at, offering to match the rest later', async () => {
    const user = userEvent.setup();
    let answer: (value: Awaited<ReturnType<typeof Matching.autoMatchAudiobook>>) => void = () =>
      undefined;

    autoMatch.mockReset().mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );

    renderInAShell(
      <AudiobookAutoMatchDialog books={BOOKS} onClose={vi.fn()} onMatched={vi.fn()} />,
    );
    await user.click(screen.getByRole('button', { name: 'Match 3 audiobooks' }));
    await user.click(await screen.findByRole('button', { name: 'Stop' }));
    answer({
      kind: 'answered',
      value: {
        outcome: 'none',
        match: null,
        score: null,
        candidates: [],
        filesSeconds: null,
        files: [],
      },
    });

    expect(await screen.findByRole('button', { name: 'Match 2 audiobooks' })).toBeInTheDocument();
    expect(autoMatch).toHaveBeenCalledTimes(1);
  });

  it('forgets a run closed part way, though it still says a match it made there', async () => {
    const user = userEvent.setup();
    const onMatched = vi.fn();
    let answer: (value: Awaited<ReturnType<typeof Matching.autoMatchAudiobook>>) => void = () =>
      undefined;

    autoMatch.mockReset().mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );

    const drawn = renderInAShell(
      <AudiobookAutoMatchDialog books={BOOKS} onClose={vi.fn()} onMatched={onMatched} />,
    );

    await user.click(screen.getByRole('button', { name: 'Match 3 audiobooks' }));
    await user.click(await screen.findByRole('button', { name: 'Close' }));
    answer({
      kind: 'answered',
      value: {
        outcome: 'matched',
        match: CANDIDATE,
        score: 95,
        candidates: [],
        filesSeconds: null,
        files: [],
      },
    });
    drawn.rerender(
      <shellContext.Provider value={aShell()}>
        <AudiobookAutoMatchDialog books={null} onClose={vi.fn()} onMatched={onMatched} />
      </shellContext.Provider>,
    );
    drawn.rerender(
      <shellContext.Provider value={aShell()}>
        <AudiobookAutoMatchDialog books={BOOKS} onClose={vi.fn()} onMatched={onMatched} />
      </shellContext.Provider>,
    );

    await waitFor(() => {
      expect(onMatched).toHaveBeenCalledOnce();
    });
    expect(screen.getByRole('button', { name: 'Match 3 audiobooks' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobookAutoMatchDialog.displayName).toBe('AudiobookAutoMatchDialog');
  });
});
