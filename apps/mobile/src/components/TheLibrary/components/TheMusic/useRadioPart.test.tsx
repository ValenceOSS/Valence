import { render, userEvent } from '@testing-library/react-native';
import { View } from 'react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchMyRadio, searchRadio } from '@ValenceClient/radio/fetchRadio';
import { useRadioPart } from '@ValenceMobile/components/TheLibrary/components/TheMusic/useRadioPart';
import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

const mockPlay = jest.fn();

jest.mock('@ValenceClient/radio/fetchRadio');
jest.mock('@ValenceClient/radio/usePlayStation', () => ({ usePlayStation: () => mockPlay }));

const aStation = (key: string, name: string): RadioStation => ({
  key,
  name,
  streamUrl: `https://example.test/${key}`,
  logoUrl: null,
  defaultLogoUrl: null,
  iconScope: null,
  country: null,
  tags: ['jazz'],
  codec: null,
  bitrate: null,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
});

const Probe = () => {
  const part = useRadioPart(true);

  return (
    <>
      {part.above}
      {part.tiles.map((tile) => (
        <View key={tile.key}>{tile.draw(100)}</View>
      ))}
    </>
  );
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  mockPlay.mockReset();
});

describe('useRadioPart', () => {
  it('shelves a profile’s stations and the rising ones, and tiles the most listened to', async () => {
    jest.mocked(fetchMyRadio).mockResolvedValue({
      favourites: [aStation('f', 'Fave FM')],
      recent: [aStation('r', 'Recent FM')],
      own: [],
    });
    jest
      .mocked(searchRadio)
      .mockImplementation((search) =>
        Promise.resolve([aStation(search.order ?? 'x', `${search.order ?? 'x'} FM`)]),
      );

    const drawn = await render(<Probe />, { wrapper: CacheScope });

    expect(await drawn.findByText('Fave FM')).toBeTruthy();
    expect(drawn.getByText('Your stations')).toBeTruthy();
    expect(drawn.getByText('Played lately')).toBeTruthy();
    expect(await drawn.findByText('trend FM')).toBeTruthy();

    await userEvent.press(await drawn.findByText('clickcount FM'));

    expect(mockPlay).toHaveBeenCalledWith(aStation('clickcount', 'clickcount FM'));
  });

  it('says so where the stations could not be read, and tries again', async () => {
    jest.mocked(fetchMyRadio).mockResolvedValue({ favourites: [], recent: [], own: [] });
    jest.mocked(searchRadio).mockRejectedValue(new Error('down'));

    const drawn = await render(<Probe />, { wrapper: CacheScope });

    expect(await drawn.findByText('The stations could not be read.')).toBeTruthy();

    await userEvent.press(drawn.getByText('Try again'));

    expect(jest.mocked(searchRadio).mock.calls.length).toBeGreaterThan(2);
  });
});
