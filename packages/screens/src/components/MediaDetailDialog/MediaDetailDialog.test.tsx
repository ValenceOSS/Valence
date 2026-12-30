import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MediaDetailDialog } from './MediaDetailDialog';
import type { ReactNode } from 'react';
import type { MediaDetail, MediaSummary } from '@ValenceContracts/schemas/Library';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import type * as MotionReact from 'motion/react';
import type * as FetchTrickplay from '@ValenceClient/playback/fetchTrickplay';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const motion = vi.hoisted(() => ({ isReduced: false }));

vi.mock('motion/react', async () => ({
  ...(await vi.importActual<typeof MotionReact>('motion/react')),
  useReducedMotion: () => motion.isReduced,
  useReducedMotionConfig: () => motion.isReduced,
}));

const detailMock = vi.hoisted(() => vi.fn());

const librariesMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/library/fetchLibrary', () => ({
  fetchMediaDetail: detailMock,
  fetchLibraries: librariesMock,
  fetchLibraryItems: vi.fn(),
}));

vi.mock('@ValenceScreens/components/LikeThisShelf/LikeThisShelf', () => ({
  LikeThisShelf: ({ mediaId, kind }: { mediaId: string | null; kind?: string }) => (
    <>
      <p>{`Like ${mediaId ?? 'nothing'}`}</p>
      <p>{`As a ${kind ?? 'film'}`}</p>
    </>
  ),
}));

const facesMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: facesMock,
}));

const watcher = vi.hoisted(() => ({ prefersBestCopy: false, isKids: false }));

vi.mock('@ValenceClient/profiles/useIsWatchingKids', () => ({
  useIsWatchingKids: () => watcher.isKids,
}));

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({
  fetchProfileList: () =>
    Promise.resolve({
      profiles: [
        {
          id: 'profile-1',
          name: 'Dan',
          colour: '#e8503a',
          avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
          askStillWatchingAfter: 3,
          showsWhatIamWatching: false,
          discordPresence: DEFAULT_DISCORD_PRESENCE,
          prefersBestCopy: watcher.prefersBestCopy,
          isOwner: true,
          hasPin: false,
          mayRequest: true,
          createdAt: '2026-08-01T00:00:00.000Z',
          updatedAt: '2026-08-01T00:00:00.000Z',
        },
      ],
      chosenProfileId: 'profile-1',
    }),
}));

const downloadsMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/downloads/fetchDownloads', () => ({
  fetchDownloads: downloadsMock,
  fetchHoldings: vi.fn(() => Promise.resolve([])),
}));

const permissions = vi.hoisted(() => ({ mayOverride: false, mayEditLibraries: false }));

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({
    may: (permission: string) =>
      (permission === 'media.override' && permissions.mayOverride) ||
      (permission === 'library.edit' && permissions.mayEditLibraries),
    mayAdminister: false,
  }),
}));

const collectionsMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/collections/fetchCollections', () => ({
  fetchCollections: collectionsMock,
  fetchCollection: vi.fn(),
  addToCollection: vi.fn(),
  createCollection: vi.fn(),
  updateCollection: vi.fn(),
}));

vi.mock('@ValenceClient/playback/fetchTrickplay', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchTrickplay>()),
  fetchTrickplay: vi.fn(() => Promise.resolve({ thumbnails: [], width: 320, height: 180 })),
}));

const preview = vi.hoisted(() => ({
  report: (isPlaying: boolean) => {
    void isPlaying;
  },
}));

vi.mock('@ValenceScreens/components/MediaPreview/MediaPreview', () => ({
  MediaPreview: ({
    actions,
    closing,
    onPlayingChange,
  }: {
    actions?: ReactNode;
    closing?: ReactNode;
    onPlayingChange?: (isPlaying: boolean) => void;
  }) => {
    preview.report = (isPlaying) => {
      onPlayingChange?.(isPlaying);
    };

    return (
      <div>
        preview
        {actions}
        {closing}
      </div>
    );
  },
}));

const summary: MediaSummary = {
  id: 'media-1',
  libraryId: 'library-1',
  title: 'Arrival',
  year: 2016,
  durationSeconds: 7200,
  width: 1920,
  height: 1080,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  addedAt: '2026-08-10T00:00:00.000Z',
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
};

const detail = (overrides: Partial<MediaDetail['metadata']> = {}): MediaDetail => ({
  id: 'media-1',
  libraryId: 'library-1',
  title: 'Arrival',
  year: 2016,
  container: 'mkv',
  durationSeconds: 7200,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 12000,
  audioStreams: [],
  subtitleStreams: [],
  addedAt: '2026-08-10T00:00:00.000Z',
  metadata: { hasPoster: true, hasBackdrop: true, hasLogo: false, ...overrides },
});

beforeEach(() => {
  detailMock.mockReset();
  detailMock.mockResolvedValue(detail());
  downloadsMock.mockReset();
  downloadsMock.mockResolvedValue([]);
  collectionsMock.mockReset();
  collectionsMock.mockResolvedValue([]);
  librariesMock.mockReset();
  librariesMock.mockResolvedValue([]);
  facesMock.mockReset();
  facesMock.mockResolvedValue([]);
});

afterEach(() => {
  motion.isReduced = false;
  permissions.mayOverride = false;
  permissions.mayEditLibraries = false;
  watcher.prefersBestCopy = false;
  watcher.isKids = false;
});

/**
 * Finds an action beside the play button, opening the menu of the rest where it was folded there.
 *
 * @param name - What the action is called.
 * @returns The square, or the menu item.
 */
const findAction = async (name: string | RegExp): Promise<HTMLElement> => {
  await waitFor(() => {
    expect(
      screen.queryAllByRole('button', { name }).length +
        screen.queryAllByRole('button', { name: 'More actions' }).length,
    ).toBeGreaterThan(0);
  });

  const [square] = screen.queryAllByRole('button', { name });

  if (square !== undefined) {
    return square;
  }

  const [menu] = screen.queryAllByRole('button', { name: 'More actions' });

  if (menu !== undefined) {
    await userEvent.setup().click(menu);
  }

  return screen.findByRole('menuitem', { name });
};

/**
 * Whether an action is offered beside the play button, either as a square or folded in the menu.
 *
 * @param name - What the action is called.
 * @returns Whether it is there.
 */
const isOffered = async (name: string | RegExp): Promise<boolean> => {
  await screen.findAllByRole('dialog');

  if (screen.queryAllByRole('button', { name }).length > 0) {
    return true;
  }

  const [menu] = screen.queryAllByRole('button', { name: 'More actions' });

  if (menu === undefined) {
    return false;
  }

  await userEvent.setup().click(menu);

  return screen.queryAllByRole('menuitem', { name }).length > 0;
};

/**
 * Presses an action beside the play button.
 *
 * @param name - What the action is called.
 */
const pressAction = async (name: string | RegExp): Promise<void> => {
  await userEvent.setup().click(await findAction(name));
};

describe('collections', () => {
  const SAGA = {
    id: '00000000-0000-4000-8000-00000000c011',
    name: 'Saga',
    description: null,
    isOrdered: true,
    hasOwnArtwork: false,
    isSmart: false,
    holds: ['film', 'series'],
    rules: null,
    owner: null,
    isMine: false,
    isShared: false,
    entryCount: 2,
    coverMediaIds: [],
    updatedAt: '2026-10-02T00:00:00.000Z',
  };

  it('offers what is like a film, where opening another title is offered', async () => {
    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        onOpenShow={vi.fn()}
      />,
    );

    expect(await screen.findByText(`Like ${summary.id}`)).toBeInTheDocument();
  });

  it('offers what is like an episode’s programme on the episode', async () => {
    renderInAnAddress(
      <MediaDetailDialog
        media={{ ...summary, seriesTitle: 'Story of Us', seasonNumber: 2, episodeNumber: 5 }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        onOpenShow={vi.fn()}
      />,
    );

    expect(await screen.findByText(`Like ${summary.id}`)).toBeInTheDocument();
    expect(screen.getByText('As a series')).toBeInTheDocument();
  });

  it('offers nothing like an extra', async () => {
    renderInAnAddress(
      <MediaDetailDialog
        media={{ ...summary, extraKind: 'trailer' }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        onOpenShow={vi.fn()}
      />,
    );

    await screen.findAllByText(summary.title);

    expect(screen.queryByText(`Like ${summary.id}`)).not.toBeInTheDocument();
  });

  it('names the collections a film is part of', async () => {
    collectionsMock.mockResolvedValue([SAGA]);

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByRole('button', { name: 'Saga' })).toBeInTheDocument();
    expect(collectionsMock).toHaveBeenCalledWith({ containing: { mediaItemId: summary.id } });
  });

  it('offers to add it to a collection to somebody who may edit the libraries', async () => {
    permissions.mayEditLibraries = true;

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await pressAction('Add to a collection');

    expect(
      await screen.findByRole('dialog', { name: `Add ${summary.title} to a collection` }),
    ).toBeInTheDocument();
  });

  it('offers nobody else a way to add it to one', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await isOffered(/Download/)).toBe(true);
    expect(await isOffered('Add to a collection')).toBe(false);
  });
});

describe('choosing where the preview is cut from', () => {
  it('is left to the admin area, even for somebody allowed to correct media', async () => {
    permissions.mayOverride = true;

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await isOffered(/Download/)).toBe(true);
    expect(await isOffered(/preview/u)).toBe(false);
  });
});

describe('MediaDetailDialog', () => {
  it('shows nothing when nothing was chosen', () => {
    renderInAnAddress(<MediaDetailDialog media={null} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers to download on a client that can keep a file', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await findAction(/Download/)).toBeInTheDocument();
  });

  it('offers no download in a browser, which cannot be trusted to keep one', async () => {
    installPlatform(aFakePlatform({ canKeepFiles: () => false }));

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await isOffered(/Download/)).toBe(false);
  });

  it('offers no download to a child’s profile', async () => {
    watcher.isKids = true;

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await isOffered(/Download/)).toBe(false);
  });

  it('draws while one of this viewer’s downloads is still being prepared', async () => {
    downloadsMock.mockResolvedValue([
      {
        id: 'download-1',
        mediaId: summary.id,
        seriesId: null,
        seriesTitle: null,
        title: 'Arrival',
        quality: 'original',
        audioLanguages: [],
        state: 'preparing',
        progress: 0.4,
        bytesPerSecond: null,
        sizeBytes: null,
        failure: null,
        askedAt: '2026-08-10T00:00:00.000Z',
        readyAt: null,
      },
    ]);

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await findAction(/Preparing 40%/)).toBeInTheDocument();
  });

  it('names itself after the item', () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Arrival' })).toBeInTheDocument();
  });

  it('offers to play in the primary button a dialog answers with', () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Play' })).toHaveAttribute('data-variant', 'primary');
  });

  it('asks for the full-size lettering, so a logo is not stretched soft across the artwork', () => {
    renderInAnAddress(
      <MediaDetailDialog
        media={{ ...summary, hasLogo: true }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    expect(document.querySelector('img[src*="/image/logo"]')).toHaveAttribute(
      'src',
      `/api/media/${summary.id}/image/logo?at=full`,
    );
  });

  it('shows what is known before any details arrive', () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
    expect(screen.getAllByText('2016').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2:00:00').length).toBeGreaterThan(0);
  });

  it('shows the overview once it arrives', async () => {
    detailMock.mockResolvedValue(detail({ overview: 'A linguist meets visitors.' }));
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText('A linguist meets visitors.')).length).toBeGreaterThan(0);
  });

  it('shows the certificate as its board issues it, and how it looks, once it arrives', async () => {
    detailMock.mockResolvedValue(detail({ certification: '12A', certificationRegion: 'GB' }));
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findByRole('img', { name: 'Rated 12A by the BBFC' })).toBeInTheDocument();
    expect(screen.getAllByText('HD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('HDR10').length).toBeGreaterThan(0);
  });

  it('names the cast with their roles', async () => {
    detailMock.mockResolvedValue(
      detail({
        cast: [{ personId: null, name: 'Amy Adams', role: 'Louise Banks', imageUrl: null }],
      }),
    );
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await screen.findAllByText('Amy Adams')).not.toHaveLength(0);
    expect(screen.getAllByText('Louise Banks').length).toBeGreaterThan(0);
  });

  it('says why the cast is empty rather than leaving a blank space', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(detailMock).toHaveBeenCalled();
    });

    expect(screen.getByRole('heading', { name: 'Cast' })).toBeInTheDocument();
    expect(
      (await screen.findAllByText(/These come from a metadata provider/)).length,
    ).toBeGreaterThan(0);
  });

  it('states when it came out, what it cost and what it took, where the catalogue said', async () => {
    detailMock.mockResolvedValue(
      detail({
        releaseDate: '2021-09-15',
        status: 'Released',
        budget: 165_000_000,
        revenue: 402_000_000,
      }),
    );
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText('15 Sept 2021')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('$165M').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$402M').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Details' })).toBeInTheDocument();
  });

  it('gives no details heading where the catalogue said none of it', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(detailMock).toHaveBeenCalled();
    });

    expect(screen.queryByRole('heading', { name: 'Details' })).not.toBeInTheDocument();
  });

  it('says why there is no synopsis rather than showing an empty paragraph', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText(/Configure a metadata provider/)).length).toBeGreaterThan(0);
  });

  it('holds the shape of what is coming while it loads', () => {
    detailMock.mockReturnValue(new Promise(() => undefined));
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(document.querySelectorAll('[data-shape]').length).toBeGreaterThan(0);
  });

  it('says which episode this is when it is one', async () => {
    detailMock.mockResolvedValue(detail({ seasonNumber: 2, episodeNumber: 5 }));
    renderInAnAddress(
      <MediaDetailDialog
        media={{ ...summary, seriesTitle: 'Story of Us', seasonNumber: 2, episodeNumber: 5 }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    expect((await screen.findAllByText('EP5')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('S2').length).toBeGreaterThan(0);

    expect(screen.getByRole('heading', { name: 'Story of Us' })).toBeInTheDocument();
  });

  it('offers the rest of the season', async () => {
    detailMock.mockResolvedValue(detail({ seasonNumber: 2, episodeNumber: 5 }));
    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        siblings={[{ ...summary, id: 'media-2', title: 'The Next One' }]}
      />,
    );

    expect(await screen.findByRole('heading', { name: 'More from season 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /The Next One/ })).toBeInTheDocument();
  });

  it('lays the rest of the season out as a paged row, so it turns without a scroll bar', async () => {
    detailMock.mockResolvedValue(detail({ seasonNumber: 2, episodeNumber: 5 }));
    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        siblings={[{ ...summary, id: 'media-2', title: 'The Next One' }]}
      />,
    );

    const row = await screen.findByRole('region', { name: 'More from season 2' });

    expect(within(row).getByRole('button', { name: /The Next One/ })).toBeInTheDocument();
  });

  it('moves to another episode on request', async () => {
    const onSelectSibling = vi.fn();
    const user = userEvent.setup();
    const sibling = { ...summary, id: 'media-2', title: 'The Next One' };

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        siblings={[sibling]}
        onSelectSibling={onSelectSibling}
      />,
    );

    await user.click(await screen.findByRole('button', { name: /The Next One/ }));

    expect(onSelectSibling).toHaveBeenCalledWith(sibling);
  });

  it('plays on request', async () => {
    const onPlay = vi.fn();
    const user = userEvent.setup();
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await user.click(screen.getByRole('button', { name: 'Play' }));

    expect(onPlay).toHaveBeenCalledWith(summary, 0);
  });

  it('closes on request', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={onClose} onPlay={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('remains readable when the details cannot be loaded at all', async () => {
    detailMock.mockResolvedValue(null);
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(detailMock).toHaveBeenCalled();
    });

    expect(screen.getByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MediaDetailDialog.displayName).toBe('MediaDetailDialog');
  });
});

describe('keeping something, and getting back to where you were', () => {
  it('offers to keep an item that is not kept', async () => {
    const onToggleKept = vi.fn();
    const actor = userEvent.setup();

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        isKept={false}
        onToggleKept={onToggleKept}
      />,
    );

    await actor.click(await screen.findByRole('button', { name: 'Add to favourites' }));

    expect(onToggleKept).toHaveBeenCalledWith(summary);
  });

  it('offers to stop keeping one that is', async () => {
    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        isKept
        onToggleKept={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole('button', { name: 'Remove from favourites' }),
    ).toBeInTheDocument();
  });

  it('offers to mark an item watched that has not been', async () => {
    const onMarkWatched = vi.fn();

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onMarkWatched={onMarkWatched}
      />,
    );

    await pressAction('Mark as watched');

    expect(onMarkWatched).toHaveBeenCalledWith(summary, true);
  });

  it('offers to take back having watched one that has been', async () => {
    const onMarkWatched = vi.fn();

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        isWatched
        onMarkWatched={onMarkWatched}
      />,
    );

    await pressAction('Mark as unwatched');

    expect(onMarkWatched).toHaveBeenCalledWith(summary, false);
  });

  it('offers nothing to keep with when nobody is listening', () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.queryByRole('button', { name: /Keep Arrival/ })).not.toBeInTheDocument();
  });

  it('offers the way back it was given, by the name it was given', async () => {
    const onBack = vi.fn();
    const actor = userEvent.setup();

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onBack={onBack}
        backLabel="the series"
      />,
    );

    await actor.click(await screen.findByRole('button', { name: 'Back to the series' }));

    expect(onBack).toHaveBeenCalled();
  });

  it('calls the way back simply Back when it was not named', async () => {
    renderInAnAddress(
      <MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} onBack={vi.fn()} />,
    );

    expect(await screen.findByRole('button', { name: 'Back' })).toBeInTheDocument();
  });

  it('offers no way back when there is nowhere to go', () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('names what an item is filed under once the details arrive', async () => {
    detailMock.mockResolvedValue(detail({ genres: ['Science fiction', 'Drama'] }));

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText('Science fiction, Drama')).length).toBeGreaterThan(0);
  });

  it('says nothing about genres for an item carrying none', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(detailMock).toHaveBeenCalled();
    });

    expect(screen.queryByText('Science fiction')).not.toBeInTheDocument();
  });

  it('offers the rest of a season, and opens the one that is chosen', async () => {
    const onSelectSibling = vi.fn();
    const actor = userEvent.setup();
    const sibling: MediaSummary = {
      ...summary,
      id: 'media-2',
      title: 'Episode 2',
      seriesTitle: 'A Sign of Affection',
      seasonNumber: 1,
      episodeNumber: 2,
    };

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        siblings={[sibling]}
        onSelectSibling={onSelectSibling}
      />,
    );

    await actor.click(await screen.findByRole('button', { name: /Episode 2/ }));

    expect(onSelectSibling).toHaveBeenCalledWith(sibling);
  });

  it('draws an item without motion for somebody who asked for less', () => {
    motion.isReduced = true;

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Arrival' })).toBeInTheDocument();
  });

  it('describes the next thing opened rather than showing it the last one’s skeletons', async () => {
    detailMock.mockReturnValue(new Promise(() => undefined));

    const view = renderInAnAddress(
      <MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />,
    );

    view.rerender(<MediaDetailDialog media={null} onClose={vi.fn()} onPlay={vi.fn()} />);

    detailMock.mockResolvedValue(detail({ overview: 'Spice must flow.' }));

    view.rerender(
      <MediaDetailDialog
        media={{ ...summary, id: 'media-2', title: 'Dune' }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    expect((await screen.findAllByText('Spice must flow.')).length).toBeGreaterThan(0);
  });
});

describe('opening one item after another', () => {
  const overlay = (name: string) => screen.getByRole('heading', { name }).parentElement;

  const logo = () => document.querySelector('img[src*="/image/logo"]');

  it('keeps the overlay up while the preview plays, rather than fading it away', () => {
    detailMock.mockResolvedValue(detail());

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    act(() => {
      preview.report(true);
    });

    expect(overlay('Arrival')?.className).not.toContain('opacity-0');
    expect(screen.getByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
  });

  it('shows the next item’s title rather than the last one’s', async () => {
    detailMock.mockResolvedValue(detail());

    const view = renderInAnAddress(
      <MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />,
    );

    view.rerender(<MediaDetailDialog media={null} onClose={vi.fn()} onPlay={vi.fn()} />);
    view.rerender(
      <MediaDetailDialog
        media={{ ...summary, id: 'media-2', title: 'Dune' }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Dune' })).toBeInTheDocument();
    });
  });

  it('lets the lettering be the title, rather than printing the name beneath it', () => {
    detailMock.mockResolvedValue(detail());

    renderInAnAddress(
      <MediaDetailDialog
        media={{ ...summary, hasLogo: true }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    const heading = screen.getByRole('heading', { name: 'Arrival' });

    expect(heading.querySelector('img')).not.toBeNull();
    expect(heading.textContent).toBe('');
  });

  it('prints the name where there is no lettering to draw', () => {
    detailMock.mockResolvedValue(detail());

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Arrival' }).textContent).toBe('Arrival');
    expect(logo()).toBeNull();
  });

  it('tries an item’s lettering again the next time it is opened', async () => {
    detailMock.mockResolvedValue(detail());

    const lettered = { ...summary, hasLogo: true };
    const view = renderInAnAddress(
      <MediaDetailDialog media={lettered} onClose={vi.fn()} onPlay={vi.fn()} />,
    );

    const shown = logo();

    if (shown === null) {
      throw new Error('The dialog drew no lettering to fail.');
    }

    fireEvent.error(shown);

    await waitFor(() => {
      expect(logo()).toBeNull();
    });

    view.rerender(<MediaDetailDialog media={null} onClose={vi.fn()} onPlay={vi.fn()} />);
    view.rerender(<MediaDetailDialog media={lettered} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(logo()).not.toBeNull();
    });
  });
});

describe('the extras a film carries', () => {
  const anExtra = (overrides: Partial<MediaSummary> = {}): MediaSummary => ({
    ...summary,
    id: 'extra-1',
    title: 'Scoring the film',
    parentId: 'media-1',
    extraKind: 'featurette',
    ...overrides,
  });

  it('says nothing of them where a film carries none', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(detailMock).toHaveBeenCalled();
    });
    await screen.findByText(/No synopsis yet/);

    expect(screen.queryByText('Extras')).not.toBeInTheDocument();
  });

  it('lists them under a heading of their own', async () => {
    detailMock.mockResolvedValue({ ...detail(), extras: [anExtra()] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getAllByText('Extras').length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText('Scoring the film').length).toBeGreaterThan(0);
  });

  it('offers the arrows to turn the extras by, since a mouse cannot scroll a row sideways', async () => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      value: 1100,
    });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      value: 2400,
    });

    detailMock.mockResolvedValue({
      ...detail(),
      extras: Array.from({ length: 8 }, (_, at) =>
        anExtra({ id: `extra-${at.toString()}`, title: `Extra ${at.toString()}` }),
      ),
    });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getAllByText('Extras').length).toBeGreaterThan(0);
    });

    expect(screen.getAllByRole('button', { name: /a page of/ })).toHaveLength(2);
  });

  it('says what sort of extra each one is, so a trailer is not mistaken for the film', async () => {
    detailMock.mockResolvedValue({ ...detail(), extras: [anExtra({ extraKind: 'trailer' })] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getAllByText('Trailer').length).toBeGreaterThan(0);
    });
  });

  it('offers no trailer of its own where a film carries none', async () => {
    detailMock.mockResolvedValue({ ...detail(), extras: [anExtra()] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getAllByText('Extras').length).toBeGreaterThan(0);
    });

    expect(await isOffered('Watch the trailer')).toBe(false);
  });

  it('offers the trailer beside playing the film, rather than only down among the extras', async () => {
    const onPlay = vi.fn();
    detailMock.mockResolvedValue({
      ...detail(),
      extras: [anExtra({ id: 'extra-trailer', title: 'A trailer', extraKind: 'trailer' })],
    });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await pressAction('Watch the trailer');

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'extra-trailer' }), 0);
  });

  it('offers the catalogue trailer where a film has none of its own on disk', async () => {
    const onPlay = vi.fn();
    detailMock.mockResolvedValue({ ...detail(), trailerKey: 'abc123' });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await pressAction('Watch the trailer');

    expect(onPlay).not.toHaveBeenCalled();
    expect(screen.getByTitle(/ trailer$/)).toHaveAttribute(
      'src',
      expect.stringContaining('youtube-nocookie.com/embed/abc123'),
    );
  });

  it('prefers the trailer on disk to the one the catalogue knows about', async () => {
    const onPlay = vi.fn();
    detailMock.mockResolvedValue({
      ...detail(),
      trailerKey: 'abc123',
      extras: [anExtra({ id: 'extra-trailer', extraKind: 'trailer' })],
    });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await pressAction('Watch the trailer');

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'extra-trailer' }), 0);
    expect(screen.queryByTitle(/ trailer$/)).not.toBeInTheDocument();
  });

  it('plays one when it is chosen, from the beginning', async () => {
    const onPlay = vi.fn();
    detailMock.mockResolvedValue({ ...detail(), extras: [anExtra()] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await waitFor(() => {
      expect(screen.getAllByText('Scoring the film').length).toBeGreaterThan(0);
    });

    await userEvent.setup().click(screen.getByRole('button', { name: 'Scoring the film' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'extra-1' }), 0);
  });
});

describe('a film held as more than one cut of itself', () => {
  const blackAndWhite: MediaSummary = {
    ...summary,
    id: 'version-1',
    parentId: 'media-1',
    versionLabel: 'B&W',
  };

  it('offers no choice where a film is held only one way', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Play/ })).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: 'Which edition to play' })).not.toBeInTheDocument();
  });

  it('offers every edition behind an arrow on the Play button', async () => {
    detailMock.mockResolvedValue({ ...detail(), versions: [blackAndWhite] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Which edition to play' })).toBeInTheDocument();
    });
  });

  it('starts on the film itself, which is what somebody pressing play expects', async () => {
    const onPlay = vi.fn();
    detailMock.mockResolvedValue({ ...detail(), versions: [blackAndWhite] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Which edition to play' })).toBeInTheDocument();
    });

    await userEvent.setup().click(screen.getByRole('button', { name: 'Play' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'media-1' }), 0);
  });

  it('chooses an edition from the arrow, and plays it from the Play button', async () => {
    const onPlay = vi.fn();
    detailMock.mockResolvedValue({ ...detail(), versions: [blackAndWhite] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    const actor = userEvent.setup();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Which edition to play' })).toBeInTheDocument();
    });

    await actor.click(screen.getByRole('button', { name: 'Which edition to play' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: /B&W/ }));

    expect(onPlay).not.toHaveBeenCalled();

    await actor.click(screen.getByRole('button', { name: 'Play B&W' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'version-1' }), 0);
  });
});

describe('playing it on a television', () => {
  it('offers no television where the caller has none to send to', async () => {
    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect(await isOffered('Play on TV')).toBe(false);
  });

  it('sends it from where this person had got to', async () => {
    const onPlayOn = vi.fn();

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        resumeSeconds={754}
        onClose={vi.fn()}
        onPlay={vi.fn()}
        onPlayOn={onPlayOn}
      />,
    );

    await pressAction('Play on TV');

    expect(onPlayOn).toHaveBeenCalledWith(summary, 754);
  });

  it('sends it from the start where this person has not begun it', async () => {
    const onPlayOn = vi.fn();

    renderInAnAddress(
      <MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} onPlayOn={onPlayOn} />,
    );

    await pressAction('Play on TV');

    expect(onPlayOn).toHaveBeenCalledWith(summary, 0);
  });
});

describe('a title from a linked server', () => {
  const FILMS = aLinkedServerFace();
  const theirCopy: MediaSummary = {
    ...summary,
    id: 'theirs-1',
    libraryId: 'theirs',
    parentId: 'media-1',
    height: 2160,
    versionLabel: '4K · Films',
  };

  beforeEach(() => {
    librariesMock.mockResolvedValue([
      aLibrary({ id: 'library-1' }),
      aLibrary({ id: 'theirs', linkedServerId: FILMS.id }),
    ]);
    facesMock.mockResolvedValue([FILMS]);
  });

  it('says which server it is from', async () => {
    renderInAnAddress(
      <MediaDetailDialog
        media={{ ...summary, libraryId: 'theirs' }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    expect((await screen.findAllByText('From Films')).length).toBeGreaterThan(0);
  });

  it('says so where its server cannot be reached', async () => {
    facesMock.mockResolvedValue([{ ...FILMS, isReachable: false }]);

    renderInAnAddress(
      <MediaDetailDialog
        media={{ ...summary, libraryId: 'theirs' }}
        onClose={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    expect(
      await screen.findByText(
        'Films can’t be reached right now. You can browse its titles, but you can’t play them until it’s back online.',
      ),
    ).toBeInTheDocument();
  });

  it('names the linked servers that also have a title held here', async () => {
    detailMock.mockResolvedValue({ ...detail(), versions: [theirCopy] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={vi.fn()} />);

    expect((await screen.findAllByText('Also on Films')).length).toBeGreaterThan(0);
  });

  it('resumes the other server’s copy where somebody got to in it', async () => {
    const onPlay = vi.fn();
    detailMock.mockResolvedValue({ ...detail(), versions: [theirCopy] });

    renderInAnAddress(
      <MediaDetailDialog
        media={summary}
        resumeSeconds={600}
        resumeCopyId="theirs-1"
        onClose={vi.fn()}
        onPlay={onPlay}
      />,
    );

    const actor = userEvent.setup();

    await actor.click(await screen.findByRole('button', { name: 'Which edition to play' }));

    await waitFor(() => {
      expect(screen.getByRole('menuitemradio', { name: /4K/u })).toBeChecked();
    });

    await actor.keyboard('{Escape}');
    await actor.click(screen.getByRole('button', { name: 'Resume from 10:00' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'theirs-1' }), 600);
  });

  it('resumes the copy here where somebody got to in it, though the best copy is preferred', async () => {
    const onPlay = vi.fn();
    watcher.prefersBestCopy = true;
    detailMock.mockResolvedValue({ ...detail(), versions: [theirCopy] });

    renderInAnAddress(
      <MediaDetailDialog media={summary} resumeSeconds={600} onClose={vi.fn()} onPlay={onPlay} />,
    );

    const actor = userEvent.setup();

    await screen.findByRole('button', { name: 'Which edition to play' });
    await actor.click(screen.getByRole('button', { name: 'Resume from 10:00' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'media-1' }), 600);
  });

  it('starts the best copy where there is nothing to resume and it is preferred', async () => {
    const onPlay = vi.fn();
    watcher.prefersBestCopy = true;
    detailMock.mockResolvedValue({ ...detail(), versions: [theirCopy] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    const actor = userEvent.setup();

    await actor.click(await screen.findByRole('button', { name: 'Which edition to play' }));

    await waitFor(() => {
      expect(screen.getByRole('menuitemradio', { name: /4K/u })).toBeChecked();
    });

    await actor.keyboard('{Escape}');
    await actor.click(screen.getByRole('button', { name: 'Play 4K · Films' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'theirs-1' }), 0);
  });

  it('keeps the copy here once it is picked, though the best copy is preferred', async () => {
    const onPlay = vi.fn();
    watcher.prefersBestCopy = true;
    detailMock.mockResolvedValue({ ...detail(), versions: [theirCopy] });

    renderInAnAddress(<MediaDetailDialog media={summary} onClose={vi.fn()} onPlay={onPlay} />);

    const actor = userEvent.setup();

    await actor.click(await screen.findByRole('button', { name: 'Which edition to play' }));
    await actor.click(
      await screen.findByRole('menuitemradio', { name: 'Original · 1080p · HDR10 · 2:00:00' }),
    );
    await actor.click(screen.getByRole('button', { name: 'Play' }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'media-1' }), 0);
  });
});
