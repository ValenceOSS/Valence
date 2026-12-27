import { screen, waitFor, within } from '@testing-library/react';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { fetchSeriesDownloadOffer } from '@ValenceClient/downloads/fetchDownloads';
import { aCatalogueTitleDetail } from '@ValenceClient/testing/aCatalogueTitleDetail';
import { ShowDialog } from './ShowDialog';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { ShowDetail, ShowSummary } from '@ValenceContracts/schemas/Show';
import type * as MotionReact from 'motion/react';
import type { ReactNode } from 'react';
import type { ShowCopy } from '@ValenceScreens/library/useShowCopies';
import type * as UseShowCopies from '@ValenceScreens/library/useShowCopies';

const motion = vi.hoisted(() => ({ isReduced: false }));

const held = vi.hoisted(() => ({ isKids: false }));

vi.mock('@ValenceClient/profiles/useIsWatchingKids', () => ({
  useIsWatchingKids: () => held.isKids,
}));

vi.mock('motion/react', async () => ({
  ...(await vi.importActual<typeof MotionReact>('motion/react')),
  useReducedMotion: () => motion.isReduced,
  useReducedMotionConfig: () => motion.isReduced,
}));

const fetchShowMock = vi.hoisted(() => vi.fn());
const fetchAskableMock = vi.hoisted(() => vi.fn());
const joinMediaRequestMock = vi.hoisted(() => vi.fn());
const me = vi.hoisted((): { value: { accountId: string; profileId: null } | null } => ({
  value: null,
}));

vi.mock('@ValenceClient/requests/fetchAskable', async () => ({
  ...(await vi.importActual<object>('@ValenceClient/requests/fetchAskable')),
  fetchAskable: fetchAskableMock,
}));

vi.mock('@ValenceClient/requests/fetchMediaRequests', async () => ({
  ...(await vi.importActual<object>('@ValenceClient/requests/fetchMediaRequests')),
  joinMediaRequest: joinMediaRequestMock,
}));

vi.mock('@ValenceClient/requests/useMe', () => ({ useMe: () => me.value }));

vi.mock('@ValenceClient/library/fetchShows', () => ({
  fetchShow: fetchShowMock,
  fetchShows: vi.fn(),
}));

vi.mock('@ValenceClient/downloads/fetchDownloads', async () => ({
  ...(await vi.importActual<object>('@ValenceClient/downloads/fetchDownloads')),
  fetchSeriesDownloadOffer: vi.fn().mockResolvedValue(null),
}));

const collectionsMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/collections/fetchCollections', () => ({
  fetchCollections: collectionsMock,
  fetchCollection: vi.fn(),
  addToCollection: vi.fn(),
  createCollection: vi.fn(),
  updateCollection: vi.fn(),
}));

const permissions = vi.hoisted(() => ({ mayEditLibraries: false }));

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({
    may: (permission: string) => permission === 'library.edit' && permissions.mayEditLibraries,
    mayAdminister: false,
    isLoading: false,
  }),
}));

vi.mock('@ValenceScreens/components/MediaPreview/MediaPreview', () => ({
  MediaPreview: ({ closing }: { closing?: ReactNode }) => (
    <div data-testid="preview">{closing}</div>
  ),
}));

vi.mock('@ValenceScreens/components/LikeThisShelf/LikeThisShelf', () => ({
  LikeThisShelf: ({ mediaId }: { mediaId: string | null }) => (
    <p>{`Like ${mediaId ?? 'nothing'}`}</p>
  ),
}));

const copies = vi.hoisted((): { value: ShowCopy[] | null } => ({ value: null }));

vi.mock('@ValenceScreens/library/useShowCopies', async () => {
  const actual = await vi.importActual<typeof UseShowCopies>(
    '@ValenceScreens/library/useShowCopies',
  );

  return {
    useShowCopies: (show: ShowSummary | null) => copies.value ?? actual.useShowCopies(show),
  };
});

const LIBRARY = '11111111-1111-4111-8111-111111111111';

const episode = (seasonNumber: number, episodeNumber: number): MediaSummary => ({
  id: `${seasonNumber.toString()}-${episodeNumber.toString()}`,
  libraryId: LIBRARY,
  title: `Episode ${episodeNumber.toString()}`,
  year: 2024,
  durationSeconds: 1400,
  width: 1920,
  height: 1080,
  videoCodec: 'h264',
  videoRange: 'SDR',
  addedAt: '2026-08-10T00:00:00.000Z',
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: null,
  seriesTitle: 'A Sign of Affection',
  seasonNumber,
  episodeNumber,
});

const summary: ShowSummary = {
  id: 'a-sign-of-affection',
  libraryId: LIBRARY,
  title: 'A Sign of Affection',
  seasonCount: 1,
  episodeCount: 3,
  latestAddedAt: '2026-08-10T00:00:00.000Z',
  coverMediaId: '9c858901-8a57-4791-81fe-4c455b099bc9',
  seriesId: null,
  year: 2024,
  rating: 8.1,
  genres: [],
};

const detail = (seasons: { seasonNumber: number; episodes: number[] }[]): ShowDetail => ({
  ...summary,
  seasons: seasons.map((season) => ({
    seasonNumber: season.seasonNumber,
    episodes: season.episodes.map((number) => episode(season.seasonNumber, number)),
  })),
});

beforeEach(() => {
  fetchShowMock.mockReset();
  collectionsMock.mockReset();
  collectionsMock.mockResolvedValue([]);
});

afterEach(() => {
  motion.isReduced = false;
  permissions.mayEditLibraries = false;
  copies.value = null;
  held.isKids = false;
});

describe('ShowDialog', () => {
  it('offers to share the programme, since that is what this dialog is about', async () => {
    const onShare = vi.fn();

    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2] }]));

    const programme = { ...summary, seriesId: '5d3e2c1b-0a9f-4e8d-9c7b-6a5f4e3d2c1b' };

    renderInAnAddress(
      <ShowDialog show={programme} onClose={vi.fn()} onPlay={vi.fn()} onShare={onShare} />,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Share' }));

    expect(onShare).toHaveBeenCalledWith(programme);
  });

  it('offers to request more of a programme the library is missing aired episodes of', async () => {
    const onRequestMore = vi.fn();

    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      tmdbId: 95396,
      shape: [
        {
          seasonNumber: 1,
          episodeCount: 2,
          episodes: [
            { episodeNumber: 1, title: '', airDate: '2022-02-18' },
            { episodeNumber: 2, title: '', airDate: '2022-02-25' },
          ],
        },
      ],
    });

    renderInAnAddress(
      <ShowDialog
        show={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onRequestMore={onRequestMore}
      />,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Request more…' }));

    expect(onRequestMore).toHaveBeenCalledWith(95396);
  });

  it('offers once, above the episodes, to request the rest of a season nobody has asked for', async () => {
    const onRequestMore = vi.fn();

    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      tmdbId: 95396,
      shape: [
        {
          seasonNumber: 1,
          episodeCount: 3,
          episodes: [
            { episodeNumber: 1, title: '', airDate: '2022-02-18' },
            { episodeNumber: 2, title: '', airDate: '2022-02-25' },
            { episodeNumber: 3, title: '', airDate: '2022-03-04' },
          ],
        },
      ],
    });

    fetchAskableMock.mockResolvedValue(aCatalogueTitleDetail({ kind: 'series', id: '95396' }));

    renderInAnAddress(
      <ShowDialog
        show={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onRequestMore={onRequestMore}
      />,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Request the rest' }));

    expect(onRequestMore).toHaveBeenCalledWith(95396, 1);
    expect(screen.queryByRole('button', { name: 'Request' })).not.toBeInTheDocument();
  });

  describe('an episode somebody asked for', () => {
    const REQUEST_ID = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

    /**
     * Draws a programme missing its second episode, which Priya asked for, while it waits to be
     * approved.
     */
    const drawn = async () => {
      fetchShowMock.mockResolvedValue({
        ...detail([{ seasonNumber: 1, episodes: [1] }]),
        tmdbId: 95396,
        shape: [
          {
            seasonNumber: 1,
            episodeCount: 2,
            episodes: [
              { episodeNumber: 1, title: '', airDate: '2022-02-18' },
              { episodeNumber: 2, title: '', airDate: '2022-02-25' },
            ],
          },
        ],
      });
      fetchAskableMock.mockResolvedValue(
        aCatalogueTitleDetail({
          kind: 'series',
          id: '95396',
          standing: {
            status: 'library',
            mediaId: 'show',
            requestId: REQUEST_ID,
            requestState: 'awaitingApproval',
            askedBy: [{ id: 'priya', name: 'Priya' }],
          },
          episodesOnTheWay: [{ season: 1, episode: 2, state: 'awaitingApproval' }],
        }),
      );
      joinMediaRequestMock.mockResolvedValue({ value: null, refusal: null });

      renderInAnAddress(
        <ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} onRequestMore={vi.fn()} />,
      );

      await waitFor(() => {
        expect(screen.getAllByText('Waiting for approval')).toHaveLength(1);
      });
    };

    afterEach(() => {
      me.value = null;
    });

    it('says how far it has got, and offers once to add you to the request somebody else made', async () => {
      me.value = { accountId: 'sam', profileId: null };
      await drawn();

      expect(screen.queryByRole('button', { name: 'Request the rest' })).not.toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'I want this too' })).toHaveLength(1);

      await userEvent.click(screen.getByRole('button', { name: 'I want this too' }));

      expect(joinMediaRequestMock).toHaveBeenCalledWith(REQUEST_ID);
    });

    it('only says how far it has got where you asked for it yourself', async () => {
      me.value = { accountId: 'priya', profileId: null };
      await drawn();

      expect(screen.queryByRole('button', { name: 'I want this too' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Request' })).not.toBeInTheDocument();
    });
  });

  it('offers to request nothing until it knows what is on its way already', async () => {
    fetchAskableMock.mockReturnValue(new Promise(() => undefined));
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      tmdbId: 95396,
      shape: [
        {
          seasonNumber: 1,
          episodeCount: 2,
          episodes: [
            { episodeNumber: 1, title: '', airDate: '2022-02-18' },
            { episodeNumber: 2, title: '', airDate: '2022-02-25' },
          ],
        },
      ],
    });

    renderInAnAddress(
      <ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} onRequestMore={vi.fn()} />,
    );

    await screen.findByText(/^Not in any library/u);

    expect(screen.queryByRole('button', { name: 'Request the rest' })).not.toBeInTheDocument();
  });

  it('offers no more to request of a programme the library holds every aired episode of', async () => {
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      tmdbId: 95396,
      shape: [
        {
          seasonNumber: 1,
          episodeCount: 1,
          episodes: [{ episodeNumber: 1, title: '', airDate: '2022-02-18' }],
        },
      ],
    });

    renderInAnAddress(
      <ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} onRequestMore={vi.fn()} />,
    );

    await screen.findByRole('button', { name: /Play Episode 1/ });

    expect(screen.queryByRole('button', { name: 'Request more…' })).not.toBeInTheDocument();
  });

  it('offers no way to share a programme it has no series for', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));

    renderInAnAddress(
      <ShowDialog
        show={{ ...summary, seriesId: null }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onShare={vi.fn()}
      />,
    );

    await screen.findByRole('button', { name: /Play Episode 1/ });

    expect(screen.queryByRole('button', { name: 'Share' })).not.toBeInTheDocument();
  });

  describe('collections', () => {
    const programme = { ...summary, seriesId: '5d3e2c1b-0a9f-4e8d-9c7b-6a5f4e3d2c1b' };

    it('names the collections the programme is part of', async () => {
      fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
      collectionsMock.mockResolvedValue([
        {
          id: '00000000-0000-4000-8000-00000000c011',
          name: 'Box set',
          description: null,
          isOrdered: false,
          hasOwnArtwork: false,
          isSmart: false,
          holds: ['film', 'series'],
          rules: null,
          owner: null,
          isMine: false,
          isShared: false,
          entryCount: 1,
          coverMediaIds: [],
          updatedAt: '2026-10-02T00:00:00.000Z',
        },
      ]);

      renderInAnAddress(<ShowDialog show={programme} onClose={vi.fn()} onPlay={vi.fn()} />);

      expect(await screen.findByRole('button', { name: 'Box set' })).toBeInTheDocument();
      expect(collectionsMock).toHaveBeenCalledWith({
        containing: { seriesId: programme.seriesId },
      });
    });

    it('offers to add it to a collection to somebody who may edit the libraries', async () => {
      permissions.mayEditLibraries = true;
      fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));

      renderInAnAddress(<ShowDialog show={programme} onClose={vi.fn()} onPlay={vi.fn()} />);

      await screen.findByRole('button', { name: /Play Episode 1/ });

      const [square] = screen.queryAllByRole('button', { name: 'Add to a collection' });
      const [menu] = screen.queryAllByRole('button', { name: 'More options' });

      if (square !== undefined) {
        await userEvent.click(square);
      } else if (menu !== undefined) {
        await userEvent.click(menu);
        await userEvent.click(await screen.findByRole('menuitem', { name: 'Add to a collection' }));
      }

      expect(
        await screen.findByRole('dialog', { name: 'Add A Sign of Affection to a collection' }),
      ).toBeInTheDocument();
    });

    it('asks after no collection for a programme it has no series for', async () => {
      fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));

      renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

      await screen.findByRole('button', { name: /Play Episode 1/ });

      expect(collectionsMock).not.toHaveBeenCalled();
    });
  });

  describe('marking episodes watched', () => {
    it('marks one episode watched from its row', async () => {
      const onMarkWatched = vi.fn();

      fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2] }]));
      renderInAnAddress(
        <ShowDialog
          show={summary}
          onClose={vi.fn()}
          onPlay={vi.fn()}
          onMarkWatched={onMarkWatched}
        />,
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Mark Episode 2 as watched' }),
      );

      expect(onMarkWatched).toHaveBeenCalledWith([expect.objectContaining({ id: '1-2' })], true);
    });

    it('marks a watched one unwatched again', async () => {
      const onMarkWatched = vi.fn();

      fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
      renderInAnAddress(
        <ShowDialog
          show={summary}
          onClose={vi.fn()}
          onPlay={vi.fn()}
          watchedFractionFor={() => 1}
          isFinished={() => true}
          onMarkWatched={onMarkWatched}
        />,
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Mark Episode 1 as unwatched' }),
      );

      expect(onMarkWatched).toHaveBeenCalledWith([expect.objectContaining({ id: '1-1' })], false);
    });

    it('marks the whole season shown at once, and offers to take it back once all are watched', async () => {
      const onMarkWatched = vi.fn();

      fetchShowMock.mockResolvedValue(
        detail([
          { seasonNumber: 1, episodes: [1, 2] },
          { seasonNumber: 2, episodes: [1] },
        ]),
      );
      const { rerender } = renderInAnAddress(
        <ShowDialog
          show={summary}
          onClose={vi.fn()}
          onPlay={vi.fn()}
          onMarkWatched={onMarkWatched}
        />,
      );

      await userEvent.click(await screen.findByRole('button', { name: /Mark season watched/ }));

      expect(onMarkWatched).toHaveBeenCalledWith(
        [expect.objectContaining({ id: '1-1' }), expect.objectContaining({ id: '1-2' })],
        true,
      );

      rerender(
        <ShowDialog
          show={summary}
          onClose={vi.fn()}
          onPlay={vi.fn()}
          isFinished={() => true}
          onMarkWatched={onMarkWatched}
        />,
      );

      expect(
        await screen.findByRole('button', { name: /Mark season unwatched/ }),
      ).toBeInTheDocument();
    });

    it('offers no marking where it is not asked for', async () => {
      fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
      renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

      await screen.findByText('1. Episode 1');

      expect(screen.queryByRole('button', { name: /as watched/ })).not.toBeInTheDocument();
    });
  });

  describe('downloading', () => {
    const PROGRAMME = { ...summary, seriesId: '5d3e2c1b-0a9f-4e8d-9c7b-6a5f4e3d2c1b' };

    beforeEach(() => {
      installPlatform(aFakePlatform({ canKeepFiles: () => true }));
      vi.mocked(fetchSeriesDownloadOffer).mockClear();
      fetchShowMock.mockResolvedValue(
        detail([
          { seasonNumber: 1, episodes: [1, 2] },
          { seasonNumber: 2, episodes: [1, 2] },
        ]),
      );
    });

    const openTheMenu = async () => {
      renderInAnAddress(<ShowDialog show={PROGRAMME} onClose={vi.fn()} onPlay={vi.fn()} />);

      const [opening] = await screen.findAllByRole('button', { name: 'Download' });

      if (opening !== undefined) {
        await userEvent.click(opening);
      }
    };

    it('offers the season on screen, every season, or picking', async () => {
      await openTheMenu();

      expect(
        await screen.findByRole('menuitem', { name: /Season 1 · 2 episodes/ }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('menuitem', { name: /Every season · 4 episodes/ }),
      ).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: /Choose episodes/ })).toBeInTheDocument();
    });

    it('costs only the season chosen', async () => {
      await openTheMenu();
      await userEvent.click(await screen.findByRole('menuitem', { name: /Season 1 · 2 episodes/ }));

      await waitFor(() => {
        expect(fetchSeriesDownloadOffer).toHaveBeenCalledWith(
          PROGRAMME.seriesId,
          expect.anything(),
          ['1-1', '1-2'],
        );
      });
    });

    it('costs only the episodes picked', async () => {
      await openTheMenu();
      await userEvent.click(await screen.findByRole('menuitem', { name: /Choose episodes/ }));

      const picking = await screen.findByRole('dialog', { name: /Choose episodes/ });
      const [secondOfTheSecond] = within(picking)
        .getAllByRole('checkbox', { name: /Episode 2/ })
        .slice(-1);

      if (secondOfTheSecond !== undefined) {
        await userEvent.click(secondOfTheSecond);
      }

      await userEvent.click(within(picking).getByRole('button', { name: 'Download 1 episode' }));

      await waitFor(() => {
        expect(fetchSeriesDownloadOffer).toHaveBeenCalledWith(
          PROGRAMME.seriesId,
          expect.anything(),
          ['2-2'],
        );
      });
    });

    it('offers no download to a child’s profile', async () => {
      held.isKids = true;
      renderInAnAddress(<ShowDialog show={PROGRAMME} onClose={vi.fn()} onPlay={vi.fn()} />);

      await screen.findByRole('button', { name: /Play Episode 1/ });

      expect(screen.queryByRole('button', { name: 'Download' })).not.toBeInTheDocument();
    });

    it('offers no download in a browser, which cannot be trusted to keep one', async () => {
      installPlatform(aFakePlatform({ canKeepFiles: () => false }));
      renderInAnAddress(<ShowDialog show={PROGRAMME} onClose={vi.fn()} onPlay={vi.fn()} />);

      await screen.findByRole('button', { name: /Play Episode 1/ });

      expect(screen.queryByRole('button', { name: 'Download' })).not.toBeInTheDocument();
    });
  });

  it('lists the episodes it holds', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2, 3] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByRole('button', { name: /Play Episode 1/ })).toBeInTheDocument();
  });

  it('says the programme is watched once every episode it holds has been', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2] }]));
    renderInAnAddress(
      <ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} watchedFractionFor={() => 1} />,
    );

    expect(await screen.findByText('Watched')).toBeInTheDocument();
  });

  it('does not say the programme is watched while an episode is not', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2] }]));
    renderInAnAddress(
      <ShowDialog
        show={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        watchedFractionFor={(id) => (id.endsWith('1') ? 1 : 0.2)}
      />,
    );

    await screen.findByRole('button', { name: /Play Episode 1/ });

    expect(screen.queryByText('Watched')).not.toBeInTheDocument();
  });

  it('shows the hole where a missing episode belongs', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2, 4] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByText('Not in any library')).toBeInTheDocument();
    expect(screen.getByText('Episode 3')).toBeInTheDocument();
  });

  it('puts the missing episode in its own place in the order', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2, 4] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await screen.findByText('Not in any library');

    const rows = screen.getAllByRole('listitem');
    const missingAt = rows.findIndex(
      (row) => within(row).queryByText('Not in any library') !== null,
    );
    const fourthAt = rows.findIndex(
      (row) => within(row).queryByRole('button', { name: /Play Episode 4/ }) !== null,
    );

    expect(missingAt).toBeGreaterThan(0);
    expect(missingAt).toBeLessThan(fourthAt);
  });

  it('says nothing about gaps in a season that has none', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2, 3] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await screen.findByRole('button', { name: /Play Episode 1/ });

    expect(screen.queryByText('Not in any library')).not.toBeInTheDocument();
  });

  it('offers a season it does not hold at all, alongside the ones it does', async () => {
    fetchShowMock.mockResolvedValue(
      detail([
        { seasonNumber: 1, episodes: [1] },
        { seasonNumber: 3, episodes: [1] },
      ]),
    );
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Season' }));

    expect(await screen.findByRole('menuitemradio', { name: /Season 2/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: /Season 1/ })).toBeInTheDocument();
  });

  it('says what the catalogue says of where the programme stands', async () => {
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      status: 'Returning Series',
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText('Returning')).length).toBeGreaterThan(0);
  });

  it('says when the next episode comes out, and which it is', async () => {
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      nextEpisode: { seasonNumber: 2, episodeNumber: 4, title: 'Four', airDate: '2999-01-01' },
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByText('Next: S2 E4 · Airs 1 Jan 2999')).toBeInTheDocument();
  });

  it('says nothing of a next episode where there is none', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await screen.findByRole('button', { name: /Play Episode 1/ });

    expect(screen.queryByText(/^Next:/)).not.toBeInTheDocument();
  });

  it('dates the episodes it holds and the ones it lacks from the catalogue', async () => {
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1, 3] }]),
      shape: [
        {
          seasonNumber: 1,
          episodeCount: 3,
          episodes: [
            {
              episodeNumber: 1,
              title: 'One',
              stillUrl: null,
              overview: null,
              airDate: '2000-01-01',
            },
            {
              episodeNumber: 2,
              title: 'Two',
              stillUrl: null,
              overview: null,
              airDate: '2999-01-01',
            },
            { episodeNumber: 3, title: 'Three', stillUrl: null, overview: null, airDate: null },
          ],
        },
      ],
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByText(/Aired 1 Jan 2000/)).toBeInTheDocument();
    expect(screen.getByText('Not in any library · Airs 1 Jan 2999')).toBeInTheDocument();
  });

  it('opens a season it holds none of, and says so of every episode', async () => {
    const user = userEvent.setup();
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      shape: [
        { seasonNumber: 1, episodeCount: 1, episodes: [] },
        {
          seasonNumber: 2,
          episodeCount: 2,
          episodes: [
            { episodeNumber: 1, title: 'A Fresh Start', stillUrl: null, overview: null },
            { episodeNumber: 2, title: 'The Second', stillUrl: null, overview: null },
          ],
        },
      ],
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Season' }));
    await user.click(await screen.findByRole('menuitemradio', { name: /Season 2/ }));

    expect(screen.getByText('1. A Fresh Start')).toBeInTheDocument();
    expect(screen.getByText('2. The Second')).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'Episodes' })).getAllByText('Not in any library'),
    ).toHaveLength(2);
  });

  it('offers nothing to play in a season it holds none of', async () => {
    const user = userEvent.setup();
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      shape: [
        { seasonNumber: 1, episodeCount: 1, episodes: [] },
        {
          seasonNumber: 2,
          episodeCount: 1,
          episodes: [{ episodeNumber: 1, title: 'A Fresh Start', stillUrl: null, overview: null }],
        },
      ],
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Season' }));
    await user.click(await screen.findByRole('menuitemradio', { name: /Season 2/ }));

    expect(screen.queryByRole('button', { name: /Play A Fresh Start/ })).not.toBeInTheDocument();
  });

  it('shows the episodes missing off the end when the catalogue says how many there are', async () => {
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1, 2] }]),
      shape: [
        {
          seasonNumber: 1,
          episodeCount: 4,
          episodes: [
            { episodeNumber: 3, title: 'Someone Is Thinking', stillUrl: null, overview: null },
            { episodeNumber: 4, title: 'What Kind of Voice?', stillUrl: null, overview: null },
          ],
        },
      ],
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await screen.findByText('3. Someone Is Thinking');

    expect(screen.getByText('4. What Kind of Voice?')).toBeInTheDocument();
  });

  it('offers the specials a series has and this library does not', async () => {
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1] }]),
      shape: [
        {
          seasonNumber: 0,
          episodeCount: 2,
          episodes: [
            { episodeNumber: 1, title: 'An OVA', stillUrl: null, overview: null },
            { episodeNumber: 2, title: 'A Short', stillUrl: null, overview: null },
          ],
        },
        { seasonNumber: 1, episodeCount: 1, episodes: [] },
      ],
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Season' }));

    expect(await screen.findByRole('menuitemradio', { name: /Specials/ })).toBeInTheDocument();
  });

  it('says nothing is missing from a series the catalogue says is complete', async () => {
    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1, 2] }]),
      shape: [{ seasonNumber: 1, episodeCount: 2, episodes: [] }],
    });
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await screen.findByRole('button', { name: /Play Episode 1/ });

    expect(screen.queryByText('Not in any library')).not.toBeInTheDocument();
  });

  it('plays the episode that was pressed', async () => {
    const onPlay = vi.fn();
    const user = userEvent.setup();
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await user.click(await screen.findByRole('button', { name: /Play Episode 2/ }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ title: 'Episode 2' }), 0);
  });

  it('shuffles from the play button, starting on an episode of the programme', async () => {
    const onShuffle = vi.fn<(episode: { title: string }) => void>();
    const user = userEvent.setup();
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2, 3] }]));
    renderInAnAddress(
      <ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} onShuffle={onShuffle} />,
    );

    await user.click(await screen.findByRole('button', { name: 'Shuffle episodes' }));

    expect(onShuffle.mock.calls[0]?.[0].title).toMatch(/^Episode [123]$/u);
  });

  it('offers no shuffle for a programme of specials alone, since a shuffle skips them', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 0, episodes: [1, 2] }]));
    renderInAnAddress(
      <ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} onShuffle={vi.fn()} />,
    );

    await screen.findAllByRole('button', { name: /Play/ });

    expect(screen.queryByRole('button', { name: 'Shuffle episodes' })).not.toBeInTheDocument();
  });

  it('shuffles from the menu of copies where the programme is in more than one library', async () => {
    const onShuffle = vi.fn<(episode: { title: string }) => void>();
    const user = userEvent.setup();
    copies.value = [
      { show: summary, server: null, isReachable: true },
      { show: { ...summary, id: 'elsewhere' }, server: 'Upstairs', isReachable: true },
    ];
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2, 3] }]));
    renderInAnAddress(
      <ShowDialog
        show={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onShuffle={onShuffle}
        onSwitchCopy={vi.fn()}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Play from' }));
    await user.click(await screen.findByRole('menuitem', { name: /Shuffle episodes/ }));

    expect(onShuffle.mock.calls[0]?.[0].title).toMatch(/^Episode [123]$/u);
  });

  it('closes when asked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={onClose} onPlay={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('draws nothing at all when no show is open', () => {
    const { container } = renderInAnAddress(
      <ShowDialog show={null} onClose={vi.fn()} onPlay={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('asks for the series it was given', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(fetchShowMock).toHaveBeenCalledWith(LIBRARY, 'a-sign-of-affection');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ShowDialog.displayName).toBe('ShowDialog');
  });
});

describe('what the header says about a series', () => {
  it('counts episodes alone for a series of one season', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1, 2, 3] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText('3 episodes')).length).toBeGreaterThan(0);
  });

  it('counts seasons as well once there is more than one', async () => {
    const across = { ...summary, seasonCount: 2, episodeCount: 6 };

    fetchShowMock.mockResolvedValue(
      detail([
        { seasonNumber: 1, episodes: [1, 2, 3] },
        { seasonNumber: 2, episodes: [1, 2, 3] },
      ]),
    );
    renderInAnAddress(<ShowDialog show={across} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByText('2 seasons · 6 episodes')).toBeInTheDocument();
  });

  it('names what a series is filed under', async () => {
    const filed = { ...summary, genres: ['Animation', 'Romance'] };

    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
    renderInAnAddress(<ShowDialog show={filed} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByText('Animation, Romance')).toBeInTheDocument();
  });

  it('names at most three of them, since a header is not a list', async () => {
    const many = {
      ...summary,
      genres: ['Animation', 'Romance', 'Drama', 'Comedy', 'Slice of life'],
    };

    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
    renderInAnAddress(<ShowDialog show={many} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByText('Animation, Romance, Drama')).toBeInTheDocument();
    expect(screen.queryByText(/Comedy/)).not.toBeInTheDocument();
  });

  it('says nothing about genres for a series carrying none', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await screen.findAllByText('3 episodes');

    expect(screen.queryByText(/Animation/)).not.toBeInTheDocument();
  });

  it('closes when asked', async () => {
    const onClose = vi.fn();
    const actor = userEvent.setup();

    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));
    renderInAnAddress(<ShowDialog show={summary} onClose={onClose} onPlay={vi.fn()} />);

    await screen.findAllByText('3 episodes');
    await actor.click(screen.getByRole('button', { name: /Close/ }));

    expect(onClose).toHaveBeenCalled();
  });

  it('offers a programme its own trailer, which sits above the seasons rather than in one', async () => {
    const onPlay = vi.fn();
    const trailer: MediaSummary = {
      ...episode(1, 1),
      id: 'show-trailer',
      title: 'A Sign of Affection (Trailer)',
      seasonNumber: null,
      episodeNumber: null,
      extraKind: 'trailer',
    };

    fetchShowMock.mockResolvedValue({
      ...detail([{ seasonNumber: 1, episodes: [1, 2] }]),
      extras: [trailer],
    });

    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Watch the trailer' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'show-trailer' }), 0);
  });

  it('offers no trailer for a programme that carries none', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));

    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await screen.findAllByText('3 episodes');

    expect(screen.queryByText('Watch the trailer')).not.toBeInTheDocument();
  });

  it('offers what is like the programme, by the episode standing for it', async () => {
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));

    renderInAnAddress(
      <ShowDialog
        show={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        onOpenShow={vi.fn()}
      />,
    );

    expect(await screen.findByText(`Like ${summary.coverMediaId}`)).toBeInTheDocument();
  });

  it('draws nothing at all without a series to draw', () => {
    const { container } = renderInAnAddress(
      <ShowDialog show={null} onClose={vi.fn()} onPlay={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('draws a series without motion for somebody who asked for less', async () => {
    motion.isReduced = true;
    fetchShowMock.mockResolvedValue(detail([{ seasonNumber: 1, episodes: [1] }]));

    renderInAnAddress(<ShowDialog show={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText('3 episodes')).length).toBeGreaterThan(0);
  });
});
