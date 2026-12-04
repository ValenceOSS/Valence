import { render, userEvent, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import { watchLiveChannel } from '@ValenceClient/live/watchLiveChannel';
import { watchLiveRecording } from '@ValenceClient/live/watchLiveRecording';
import { showActionSheet } from '@ValenceMobile/platform/showActionSheet';
import { TheLiveTv } from './TheLiveTv';

jest.mock('@ValenceClient/query/readFromServer', () => ({ readFromServer: jest.fn() }));

jest.mock('@ValenceClient/live/watchLiveChannel', () => ({ watchLiveChannel: jest.fn() }));

jest.mock('@ValenceClient/live/watchLiveRecording', () => ({ watchLiveRecording: jest.fn() }));

jest.mock('@ValenceMobile/platform/showActionSheet', () => ({ showActionSheet: jest.fn() }));

jest.mock('@ValenceMobile/platform/settleTheOrientation', () => ({
  settleTheOrientation: jest.fn(() => Promise.resolve()),
}));

/**
 * A channel the guide carries, numbered by where it stands.
 *
 * @param at - Where it stands.
 * @returns The channel.
 */
const aChannel = (at: number) => ({
  id: `3fa85f64-5717-4562-b3fc-${at.toString().padStart(12, '0')}`,
  sourceId: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
  number: at.toString(),
  name: `Channel ${at.toString()}`,
  group: null,
  region: null,
  health: 'onAir' as const,
  checkedAt: null,
  hasLogo: false,
  isFavourite: false,
  isEmbedded: false,
});

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe('TheLiveTv', () => {
  it('draws the first channels of a long list rather than every one of them', async () => {
    jest.mocked(readFromServer).mockResolvedValue({
      hasProxy: false,
      channels: Array.from({ length: 500 }, (_, at) => aChannel(at + 1)),
      programmes: [],
    });

    const drawn = await render(<TheLiveTv header={null} />, { wrapper: CacheScope });

    expect(await drawn.findByText('1 · Channel 1')).toBeTruthy();
    expect(drawn.queryByText('500 · Channel 500')).toBeNull();
  });

  it('plays a programme chosen from a channel’s catch-up, and never the channel live', async () => {
    const recording = {
      startsAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      endsAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      title: 'World Desk',
      description: null,
    };

    jest
      .mocked(readFromServer)
      .mockImplementation((path: string) =>
        Promise.resolve(
          path.includes('/recordings')
            ? { recordings: [recording] }
            : { hasProxy: false, channels: [{ ...aChannel(1), archiveDays: 3 }], programmes: [] },
        ),
      );
    jest.mocked(watchLiveChannel).mockReturnValue(new Promise(() => undefined));
    jest.mocked(watchLiveRecording).mockReturnValue(new Promise(() => undefined));
    jest.mocked(showActionSheet).mockImplementation((sheet, onPicked) => {
      onPicked(sheet.options.indexOf('Catch up'));
    });

    const drawn = await render(<TheLiveTv header={null} />, { wrapper: CacheScope });

    await userEvent.longPress(await drawn.findByLabelText('Watch Channel 1'));
    await userEvent.press(await drawn.findByLabelText('World Desk'));

    await waitFor(
      () => {
        expect([
          jest.mocked(watchLiveChannel).mock.calls.length,
          jest.mocked(watchLiveRecording).mock.calls.length,
        ]).toEqual([0, 1]);
      },
      { timeout: 4000 },
    );
  });
});
