import { act, screen, waitFor } from '@testing-library/react';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HrefOf } from '@ValenceScreens/navigation/HrefOf';
import { RailCard } from './RailCard';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import type * as FetchLibrary from '@ValenceClient/library/fetchLibrary';

const DUMMY = aLinkedServerFace({ name: 'Dummy' });

vi.mock('@ValenceClient/library/fetchLibrary', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchLibrary>()),
  fetchLibraries: () =>
    Promise.resolve([
      aLibrary({ id: '00000000-0000-4000-8000-000000000000' }),
      aLibrary({ id: 'theirs', linkedServerId: DUMMY.id }),
      aLibrary({ id: 'stranger', linkedServerId: '00000000-0000-4000-8000-00000000dead' }),
    ]),
}));

vi.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: () => Promise.resolve([DUMMY]),
}));

vi.mock('@ValenceClient/linking/fetchThisServerFace', () => ({
  fetchThisServerFace: () =>
    Promise.resolve({ name: 'Valence', colour: '#3a8ee8', pictureAt: null }),
}));

const MEDIA: MediaSummary = {
  id: '9c858901-8a57-4791-81fe-4c455b099bc9',
  libraryId: '00000000-0000-4000-8000-000000000000',
  title: 'Parasite',
  year: 2019,
  durationSeconds: 7920,
  width: 1920,
  height: 1080,
  videoCodec: 'h264',
  videoRange: 'SDR',
  addedAt: '2026-01-01T00:00:00.000Z',
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
};

const DETAIL = {
  ...MEDIA,
  container: 'mkv',
  bitrateKbps: 12000,
  audioStreams: [{ index: 1, codec: 'aac', channels: 2, language: 'kor', isAtmos: false }],
  subtitleStreams: [{ index: 2, format: 'srt', language: 'eng', isForced: false }],
  metadata: {
    hasPoster: true,
    hasBackdrop: true,
    hasLogo: false,
    seriesId: null,
    seriesTitle: null,
    rating: 8.5,
    genres: ['Thriller', 'Drama'],
    overview: 'A family talks its way into another one.',
  },
};

/**
 * A pointer event that says what kind of pointer it came from.
 */
const pointerEvent = (kind: string, pointerType: string): Event => {
  const event = new MouseEvent(kind, { bubbles: true });

  Object.defineProperty(event, 'pointerType', { value: pointerType });

  return event;
};

/**
 * The address a request was made to, whichever shape fetch was handed.
 */
const urlOf = (input: RequestInfo | URL): string => {
  if (typeof input === 'string') {
    return input;
  }

  return input instanceof URL ? input.href : input.url;
};

/**
 * A mouse resting on the card, which is the only thing that opens it.
 */
const restOn = async (element: Element, pointerType = 'mouse') => {
  await act(async () => {
    element.dispatchEvent(pointerEvent('pointerover', pointerType));
    await Promise.resolve();
  });

  await act(async () => {
    vi.advanceTimersByTime(700);
    await Promise.resolve();
  });
};

/**
 * Measures the card as a browser would lay it out: the card itself, and its picture within it.
 */
const shapedAs = (card: { width: number; height: number }, pictureHeight: number) => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(
    this: Element,
  ) {
    return (this.getAttribute('class') ?? '').includes('aspect-')
      ? new DOMRect(100, 100, card.width, pictureHeight)
      : new DOMRect(100, 100, card.width, card.height);
  });
};

/**
 * Lets whatever the card asked for arrive.
 */
const flush = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
};

const cardHolder = (container: HTMLElement): Element => {
  const holder = container.firstElementChild;

  if (holder === null) {
    throw new Error('The card drew nothing.');
  }

  return holder;
};

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });

  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(100, 100, 240, 135),
  );

  Object.defineProperty(HTMLMediaElement.prototype, 'play', {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });

  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(DETAIL) }),
  );

  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('hover'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('RailCard', () => {
  it('is a link to its page inside the shell, so it can be opened in a new tab', () => {
    renderInAnAddress(
      <HrefOf.Provider value={(change) => `/home?inspecting=${String(change.inspecting)}`}>
        <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />
      </HrefOf.Provider>,
    );

    expect(screen.getByRole('link', { name: /Parasite/ })).toHaveAttribute(
      'href',
      `/home?inspecting=${MEDIA.id}`,
    );
  });

  it('draws the item it stands for', () => {
    renderInAnAddress(<RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />);

    expect(screen.getByText('Parasite')).toBeInTheDocument();
  });

  it('marks this server beside a linked one where both have the title', async () => {
    renderInAnAddress(
      <RailCard
        media={MEDIA}
        copies={[{ ...MEDIA, id: 'their-copy', libraryId: 'theirs' }]}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    expect(await screen.findByRole('img', { name: 'From Valence' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'From Dummy' })).toBeInTheDocument();
  });

  it('marks nothing on a title only this server has', async () => {
    renderInAnAddress(<RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />);
    await flush();

    expect(screen.queryByRole('img', { name: /^From / })).not.toBeInTheDocument();
  });

  it('never takes a linked library whose server it cannot name for this server’s own', async () => {
    renderInAnAddress(
      <RailCard
        media={{ ...MEDIA, libraryId: 'stranger' }}
        copies={[{ ...MEDIA, id: 'their-copy', libraryId: 'theirs' }]}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    expect(await screen.findByRole('img', { name: 'From Dummy' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'From Valence' })).not.toBeInTheDocument();
  });

  it('marks only the linked server on a title only it has', async () => {
    renderInAnAddress(
      <RailCard media={{ ...MEDIA, libraryId: 'theirs' }} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(await screen.findByRole('img', { name: 'From Dummy' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'From Valence' })).not.toBeInTheDocument();
  });

  it('says how many episodes of a programme are left to watch, and nothing for none', () => {
    const { rerender } = renderInAnAddress(
      <RailCard media={MEDIA} isSeries unwatchedCount={4} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(screen.getByRole('img', { name: '4 episodes left' })).toBeInTheDocument();

    rerender(
      <RailCard media={MEDIA} isSeries unwatchedCount={0} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(screen.queryByRole('img', { name: /left/ })).not.toBeInTheDocument();
  });

  it('ticks a programme only once every season that has aired is watched, not its first alone', async () => {
    const episode = { ...MEDIA, seriesTitle: 'Severance', seasonNumber: 1, episodeNumber: 1 };
    const show = (secondAirsOn: string) => ({
      id: 'severance',
      libraryId: MEDIA.libraryId,
      title: 'Severance',
      seasonCount: 1,
      episodeCount: 1,
      latestAddedAt: MEDIA.addedAt,
      coverMediaId: MEDIA.id,
      seasons: [{ seasonNumber: 1, episodes: [episode] }],
      shape: [
        {
          seasonNumber: 1,
          episodeCount: 1,
          episodes: [{ episodeNumber: 1, title: 'One', airDate: '2022-02-18' }],
        },
        {
          seasonNumber: 2,
          episodeCount: 1,
          episodes: [{ episodeNumber: 1, title: 'Two', airDate: secondAirsOn }],
        },
      ],
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(show('2025-01-17')),
      }),
    );

    const { unmount } = renderInAnAddress(
      <RailCard
        media={episode}
        isSeries
        unwatchedCount={0}
        watchedFraction={1}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    await flush();

    expect(screen.queryByRole('img', { name: 'Watched' })).not.toBeInTheDocument();

    unmount();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(show('2099-01-01')),
      }),
    );

    renderInAnAddress(
      <RailCard media={episode} isSeries unwatchedCount={0} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(await screen.findByRole('img', { name: 'Watched' })).toBeInTheDocument();
  });

  it('never ticks a programme for the episode that stands for it', () => {
    renderInAnAddress(
      <RailCard
        media={MEDIA}
        isSeries
        unwatchedCount={3}
        watchedFraction={1}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    expect(screen.queryByRole('img', { name: 'Watched' })).not.toBeInTheDocument();
  });

  it('draws how far through the episode a programme stands for somebody is, where they are part way', () => {
    renderInAnAddress(
      <RailCard
        media={MEDIA}
        isSeries
        unwatchedCount={3}
        watchedFraction={0.4}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    expect(screen.getByRole('progressbar', { name: 'Watched' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
    expect(screen.queryByRole('img', { name: 'Watched' })).not.toBeInTheDocument();
  });

  it('reads nothing aloud in writing over the clip, since a preview carries no subtitles', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    expect(vi.mocked(fetch).mock.calls.some(([url]) => urlOf(url).includes('/subtitles'))).toBe(
      false,
    );
  });

  it('opens the page when the card is chosen', async () => {
    const onInspect = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<RailCard media={MEDIA} onPlay={vi.fn()} onInspect={onInspect} />);

    await actor.click(screen.getByRole('button', { name: /Parasite/ }));

    expect(onInspect).toHaveBeenCalledWith(MEDIA);
  });

  it('does not open on the way past, only where a pointer rests', () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    act(() => {
      cardHolder(container).dispatchEvent(pointerEvent('pointerover', 'mouse'));
    });

    expect(screen.queryByRole('button', { name: 'More about Parasite' })).not.toBeInTheDocument();
  });

  it('opens once a pointer has rested on it', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container));

    expect(screen.getByRole('button', { name: 'More about Parasite' })).toBeInTheDocument();
  });

  it('does not open for a finger, which has nowhere to rest', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container), 'touch');

    expect(screen.queryByRole('button', { name: 'More about Parasite' })).not.toBeInTheDocument();
  });

  it('does not open inside a dialog, where it would be drawn under the dialog', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} growsOnHover={false} />,
    );

    await restOn(cardHolder(container));

    expect(screen.queryByRole('button', { name: 'More about Parasite' })).not.toBeInTheDocument();
  });

  it('reads the rest of what is known about the item once it is open', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container));
    await flush();

    expect(await screen.findByText('A family talks its way into another one.')).toBeInTheDocument();
  });

  it('names the genres, up to the number worth naming', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container));
    await flush();

    expect(await screen.findByText('Thriller')).toBeInTheDocument();
  });

  it('opens the page from anywhere on the open card, not from a small button', async () => {
    const onInspect = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={onInspect} />,
    );

    await restOn(cardHolder(container));
    await actor.click(screen.getByRole('button', { name: 'More about Parasite' }));

    expect(onInspect).toHaveBeenCalledWith(MEDIA);
  });

  it('plays from the open card without also opening the page behind it', async () => {
    const onPlay = vi.fn();
    const onInspect = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={onPlay} onInspect={onInspect} />,
    );

    await restOn(cardHolder(container));
    await actor.click(screen.getByRole('button', { name: 'Play' }));

    expect(onPlay).toHaveBeenCalledWith(MEDIA, 0);
    expect(onInspect).not.toHaveBeenCalled();
  });

  it('offers to resume where somebody left it', async () => {
    const onPlay = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderInAnAddress(
      <RailCard
        media={MEDIA}

        resumeSeconds={2103}
        onPlay={onPlay}
        onInspect={vi.fn()}
      />,
    );

    await restOn(cardHolder(container));
    await actor.click(screen.getByRole('button', { name: /Resume from/ }));

    expect(onPlay).toHaveBeenCalledWith(MEDIA, 2103);
  });

  it('closes when the pointer leaves', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container));

    await act(async () => {
      screen
        .getByRole('button', { name: 'More about Parasite' })
        .parentElement?.dispatchEvent(pointerEvent('pointerout', 'mouse'));
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'More about Parasite' })).not.toBeInTheDocument();
    });
  });
});

describe('a card drawn as its picture alone', () => {
  it('rests as the picture with what is new about it said aloud, not a name beneath', () => {
    renderInAnAddress(
      <RailCard
        media={MEDIA}
        look="art"
        flag="Recently added"
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Parasite, Recently added' })).toBeInTheDocument();
    expect(screen.getByText('Recently added')).toBeInTheDocument();
  });

  it('opens the page when the picture is chosen', async () => {
    const onInspect = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<RailCard media={MEDIA} look="art" onPlay={vi.fn()} onInspect={onInspect} />);

    await actor.click(screen.getByRole('button', { name: 'Parasite' }));

    expect(onInspect).toHaveBeenCalledWith(MEDIA);
  });
});

describe('what the open card offers besides playing', () => {
  it('folds everything else into a menu where there is more than one thing', async () => {
    const onHide = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderInAnAddress(
      <RailCard
        media={MEDIA}
        resumeSeconds={60}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        onToggleKept={vi.fn()}
        onHide={onHide}
      />,
    );

    await restOn(cardHolder(container));
    await actor.click(screen.getByRole('button', { name: 'More options for Parasite' }));
    await actor.click(await screen.findByRole('menuitem', { name: 'Hide' }));

    expect(onHide).toHaveBeenCalledWith(MEDIA);
  });

  it('offers to take it off continue watching, and closes once chosen', async () => {
    const onDismiss = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} onDismiss={onDismiss} />,
    );

    await restOn(cardHolder(container));
    await actor.click(screen.getByRole('button', { name: 'Remove from Continue watching' }));

    expect(onDismiss).toHaveBeenCalledWith(MEDIA);
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Remove from Continue watching' }),
      ).not.toBeInTheDocument();
    });
  });

  it('offers nothing of the kind on a card that is not on continue watching', async () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} onToggleKept={vi.fn()} />,
    );

    await restOn(cardHolder(container));

    expect(
      screen.queryByRole('button', { name: 'Remove from Continue watching' }),
    ).not.toBeInTheDocument();
  });

  it('keeps a single thing beside the play button, with no menu for it', async () => {
    const onToggleKept = vi.fn();
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} onToggleKept={onToggleKept} />,
    );

    await restOn(cardHolder(container));

    expect(
      screen.queryByRole('button', { name: 'More options for Parasite' }),
    ).not.toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Add to favourites' }));

    expect(onToggleKept).toHaveBeenCalledWith(MEDIA);
  });
});

describe('what the resting card offers, for a keyboard or a finger', () => {
  it('stands on the poster when asked to', () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} shape="poster" onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      `/api/media/${MEDIA.id}/image/poster?size=small`,
    );
    expect(container.querySelector('.aspect-\\[2\\/3\\]')).not.toBeNull();
  });

  it("stands a card for a whole programme on the programme's poster, whatever shape was asked", () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} isSeries shape="wide" onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      `/api/media/${MEDIA.id}/image/poster?size=small`,
    );
    expect(container.querySelector('.aspect-video')).toBeNull();
  });

  it('lies flat on the backdrop unless asked otherwise', () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      `/api/media/${MEDIA.id}/image/backdrop?size=medium`,
    );
    expect(container.querySelector('.aspect-video')).not.toBeNull();
  });

  it('asks for the middle-sized backdrop where it is drawn larger than a rail draws it', () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} drawsLarge />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      `/api/media/${MEDIA.id}/image/backdrop?size=medium`,
    );
  });

  it('asks for the middle-sized poster where it stands upright larger than a rail draws it', () => {
    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} shape="poster" onPlay={vi.fn()} onInspect={vi.fn()} drawsLarge />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      `/api/media/${MEDIA.id}/image/poster?size=medium`,
    );
  });

  it('falls back to the backdrop for something with no poster', () => {
    const { container } = renderInAnAddress(
      <RailCard
        media={{ ...MEDIA, hasPoster: false }}
        shape="poster"
        onPlay={vi.fn()}
        onInspect={vi.fn()}
      />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      `/api/media/${MEDIA.id}/image/backdrop?size=medium`,
    );
  });

  it('opens its preview wide enough to watch, however narrow the poster', async () => {
    shapedAs({ width: 120, height: 220 }, 180);

    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} shape="poster" onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container));

    const panel = screen.getByRole('button', { name: 'More about Parasite' }).parentElement;

    expect(panel?.style.width).toBe('412px');
  });

  it('opens a wide card no narrower than a preview can be watched at, either', async () => {
    shapedAs({ width: 200, height: 150 }, 112);

    const { container } = renderInAnAddress(
      <RailCard media={MEDIA} onPlay={vi.fn()} onInspect={vi.fn()} />,
    );

    await restOn(cardHolder(container));

    const panel = screen.getByRole('button', { name: 'More about Parasite' }).parentElement;

    expect(panel?.style.width).toBe('412px');
  });
});
