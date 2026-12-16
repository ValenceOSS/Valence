import { pickFromAMenu } from '@ValenceMobile/testing/pickFromAMenu';
import { theAMenuItems } from '@ValenceMobile/testing/theAMenuItems';
import { render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fetchLibraries, fetchMediaDetail } from '@ValenceClient/library/fetchLibrary';
import { fetchLinkedServerFaces } from '@ValenceClient/linking/fetchLinkedServerFaces';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import { fetchWatchProgress } from '@ValenceClient/playback/watchProgress';
import { markWatched } from '@ValenceClient/playback/markWatched';
import { fetchMyPermissions } from '@ValenceClient/session/fetchMyPermissions';
import { holdAWindowOf } from '@ValenceMobile/testing/holdAWindowOf';
import { sendVideoCommand } from '@ValenceClient/video/videoDevices';
import { useVideoDevices } from '@ValenceClient/video/useVideoDevices';
import { ATitle } from './ATitle';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { MediaDetailSchema, MediaSummarySchema } from '@ValenceContracts/schemas/Library';
import { useLikeThis } from '@ValenceClient/library/useLikeThis';
import type { ReactNode } from 'react';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';

jest.mock('@ValenceClient/library/fetchLibrary');
jest.mock('@ValenceClient/library/useLikeThis', () => ({ useLikeThis: jest.fn() }));
jest.mock('@ValenceClient/linking/fetchLinkedServerFaces');
jest.mock('@ValenceClient/session/fetchMyPermissions');
jest.mock('@ValenceClient/playback/markWatched', () => ({ markWatched: jest.fn() }));
jest.mock('@ValenceClient/video/useVideoDevices', () => ({ useVideoDevices: jest.fn() }));
jest.mock('@ValenceClient/video/videoDevices', () => ({
  ...jest.requireActual<object>('@ValenceClient/video/videoDevices'),
  sendVideoCommand: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('@ValenceClient/playback/watchProgress', () => ({
  ...jest.requireActual<object>('@ValenceClient/playback/watchProgress'),
  fetchWatchProgress: jest.fn(),
}));

const around = (children: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const detailOf = (overrides: Partial<MediaDetail> = {}): MediaDetail =>
  MediaDetailSchema.parse({
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    libraryId: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
    title: 'Arrival',
    year: 2016,
    container: 'mkv',
    durationSeconds: 6960,
    videoCodec: 'hevc',
    videoRange: 'SDR',
    width: 3840,
    height: 2160,
    bitrateKbps: 12000,
    audioStreams: [
      { index: 1, codec: 'eac3', channels: 6, language: 'eng', isDefault: true, isAtmos: false },
    ],
    subtitleStreams: [],
    addedAt: '2026-01-01T00:00:00.000Z',
    metadata: {
      overview: 'Linguists meet a ship.',
      hasPoster: true,
      hasBackdrop: false,
      hasLogo: false,
    },
    ...overrides,
  });

const partWayThrough = (positionSeconds: number) => {
  jest.mocked(fetchWatchProgress).mockResolvedValue([
    {
      mediaId: 'one',
      positionSeconds,
      durationSeconds: 6960,
      isFinished: false,
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ]);
};

const ALIKE = MediaSummarySchema.parse({
  id: '3fa85f64-5717-4562-b3fc-2c963f66afb1',
  libraryId: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
  title: 'Contact',
  year: 1997,
  durationSeconds: 9000,
  width: 1920,
  height: 1080,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  addedAt: '2026-01-01T00:00:00.000Z',
});

beforeEach(() => {
  holdAWindowOf(393, 852);
  jest.mocked(useLikeThis).mockReset().mockReturnValue([ALIKE]);
  jest.mocked(fetchMediaDetail).mockReset();
  jest.mocked(fetchLibraries).mockReset().mockResolvedValue([]);
  jest.mocked(fetchLinkedServerFaces).mockReset().mockResolvedValue([]);
  jest.mocked(fetchWatchProgress).mockReset().mockResolvedValue([]);
  jest.mocked(useVideoDevices).mockReset().mockReturnValue([]);
  jest.mocked(sendVideoCommand).mockClear();
  jest
    .mocked(fetchMyPermissions)
    .mockReset()
    .mockResolvedValue({ permissions: ['sharing.link'], isAdministrator: false });
});

describe('ATitle', () => {
  it('names the title', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getAllByText('Arrival').length).toBeGreaterThan(0);
    });
  });

  it('offers what is like a film', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('More like this')).toBeTruthy();
    expect(drawn.getByLabelText('Contact')).toBeTruthy();
    expect(useLikeThis).toHaveBeenCalledWith('one');
  });

  it('leaves what is like an episode to its programme’s page', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(
      detailOf({
        metadata: {
          seriesTitle: 'Severance',
          seasonNumber: 1,
          episodeNumber: 1,
          hasPoster: true,
          hasBackdrop: false,
          hasLogo: false,
        },
      }),
    );

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getAllByText('Arrival').length).toBeGreaterThan(0);
    });
    expect(drawn.queryByText('More like this')).toBeNull();
  });

  it('offers to share it to an account that may hand out links', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByRole('button', { name: 'Share' })).toBeTruthy();
  });

  it('offers no way to share to an account that may not, such as a shared demo', async () => {
    jest
      .mocked(fetchMyPermissions)
      .mockResolvedValue({ permissions: [], isAdministrator: false, isDemo: true });
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(fetchMyPermissions).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(drawn.getAllByText('Arrival').length).toBeGreaterThan(0);
    });

    expect(drawn.queryByRole('button', { name: 'Share' })).toBeNull();
  });

  it.each([
    { who: 'an adult’s profile', isKids: false, isOffered: true },
    { who: 'a child’s profile', isKids: true, isOffered: false },
  ])('offers downloading and sharing to $who only where it may', async ({ isKids, isOffered }) => {
    jest.mocked(fetchMyPermissions).mockResolvedValue({
      permissions: ['sharing.link', 'download.media'],
      isAdministrator: false,
    });
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const cache = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
    });

    cache.setQueryData(profileQueries.watching().queryKey, aViewerProfile({ isKids }));

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(fetchMyPermissions).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(drawn.getAllByText('Arrival').length).toBeGreaterThan(0);
    });

    if (isOffered) {
      expect(await drawn.findByRole('button', { name: 'Share' })).toBeTruthy();
      expect(drawn.getByRole('button', { name: 'Download' })).toBeTruthy();
    } else {
      expect(drawn.queryByRole('button', { name: 'Share' })).toBeNull();
      expect(drawn.queryByRole('button', { name: 'Download' })).toBeNull();
    }
  });

  it('says how long it runs', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText(/1h 56m/)).toBeTruthy();
    });
  });

  it('says what it is about', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Linguists meet a ship.')).toBeTruthy();
    });
  });

  it('offers to play it, and says which one', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const onWatch = jest.fn();
    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={onWatch}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Play')).toBeTruthy();
    });

    await userEvent.press(drawn.getByText('Play'));

    expect(onWatch).toHaveBeenCalledWith('one', 0);
  });

  it('says so where the title could not be read', async () => {
    jest.mocked(fetchMediaDetail).mockRejectedValue(new Error('gone'));

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Couldn’t load that title.')).toBeTruthy();
    });
  });

  it('offers a way back', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const onBack = jest.fn();
    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={onBack}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText('Back')).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText('Back'));

    expect(onBack).toHaveBeenCalled();
  });

  it('offers to carry on where they got part way through', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    partWayThrough(4200);

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Resume from 1h 10m')).toBeTruthy();
    });
  });

  it('starts them where they left, not at the beginning', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    partWayThrough(4200);

    const onWatch = jest.fn();
    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={onWatch}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Resume from 1h 10m')).toBeTruthy();
    });

    await userEvent.press(drawn.getByText('Resume from 1h 10m'));

    expect(onWatch).toHaveBeenCalledWith('one', 4200);
  });

  it('plays it on the television, from where they left, and brings up its remote', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    jest.mocked(useVideoDevices).mockReturnValue([
      {
        clientId: 'living-room',
        label: 'Valence on Living Room TV',
        kind: 'tv',
        nowWatching: null,
      },
    ]);
    partWayThrough(4200);

    const onToTheRemote = jest.fn();
    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={onToTheRemote}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Resume from 1h 10m')).toBeTruthy();
    });

    await userEvent.press(drawn.getByRole('button', { name: 'Play on Valence on Living Room TV' }));

    expect(sendVideoCommand).toHaveBeenCalledWith(
      'living-room',
      expect.objectContaining({ kind: 'play', mediaId: 'one', startSeconds: 4200 }),
    );
    expect(onToTheRemote).toHaveBeenCalled();
  });

  it('offers no television where none is on', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('Play')).toBeTruthy();
    expect(drawn.queryByRole('button', { name: /Play on/ })).toBeNull();
  });

  it('still lets them start again, which is a thing they have to ask for', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    partWayThrough(4200);

    const onWatch = jest.fn();
    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={onWatch}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText('Start again')).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText('Start again'));

    expect(onWatch).toHaveBeenCalledWith('one', 0);
  });

  it('says nothing about carrying on where they barely started', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    partWayThrough(3);

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Play')).toBeTruthy();
    });

    expect(drawn.queryByText('Start again')).toBeNull();
  });

  it('says which linked server a title comes from', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    jest
      .mocked(fetchLibraries)
      .mockResolvedValue([
        aLibrary({ id: detailOf().libraryId, linkedServerId: aLinkedServerFace().id }),
      ]);
    jest.mocked(fetchLinkedServerFaces).mockResolvedValue([aLinkedServerFace()]);

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('From Films')).toBeTruthy();
  });

  it('marks it watched from its own button beneath Play', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    jest.mocked(markWatched).mockResolvedValue();

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await userEvent.press(await drawn.findByLabelText('Watched'));

    const [marked, isWatched] = jest.mocked(markWatched).mock.calls[0] ?? [];

    expect(marked?.map((item) => item.id)).toEqual([detailOf().id]);
    expect(isWatched).toBe(true);
  });

  it('keeps the rarer things in the menu beside the round buttons', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    await drawn.findByLabelText('More');

    expect(theAMenuItems()).toEqual(['Add to a collection', 'Hide']);
  });

  it('starts a watch party on it, where the phone can', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(detailOf());
    const onStartParty = jest.fn();

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
          onStartParty={onStartParty}
        />,
      ),
    );

    await drawn.findByLabelText('More');
    await pickFromAMenu('Watch together');

    expect(onStartParty).toHaveBeenCalledWith('one', 0);
  });

  it('sets its facts above its badges on a phone', async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(
      detailOf({
        metadata: { ...detailOf().metadata, certification: '15', certificationRegion: 'GB' },
      }),
    );

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('2016 · 1h 56m')).toBeTruthy();
    expect(drawn.getByText('2016 · 1h 56m').parent).not.toHaveStyle({ flexWrap: 'wrap' });
    expect(drawn.getByLabelText('Rated 15 by the BBFC')).toBeTruthy();
    expect(drawn.getByText('4K')).toBeTruthy();
  });

  it('lays its facts and badges out in one row, opened out', async () => {
    holdAWindowOf(669, 871);
    jest.mocked(fetchMediaDetail).mockResolvedValue(
      detailOf({
        metadata: { ...detailOf().metadata, certification: '15', certificationRegion: 'GB' },
      }),
    );

    const drawn = await render(
      around(
        <ATitle
          mediaId="one"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtPerson={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onToTheRemote={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('2016 · 1h 56m')).toBeTruthy();
    expect(drawn.getByText('2016 · 1h 56m').parent).toHaveStyle({ flexWrap: 'wrap' });
    expect(drawn.getByLabelText('Rated 15 by the BBFC')).toBeTruthy();
    expect(drawn.getByText('4K')).toBeTruthy();
  });
});
