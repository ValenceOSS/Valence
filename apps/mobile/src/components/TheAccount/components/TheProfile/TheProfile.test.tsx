import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchProfiles, saveProfile } from '@ValenceClient/profiles/fetchProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { TheProfile } from './TheProfile';

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/profiles/fetchProfiles', () => ({
  ...jest.requireActual<object>('@ValenceClient/profiles/fetchProfiles'),
  fetchProfiles: jest.fn(),
  saveProfile: jest.fn(),
}));

beforeEach(() => {
  jest.mocked(saveProfile).mockClear();
  jest.mocked(useServerHas).mockReturnValue(true);
  installPlatform(aFakePlatform());
  jest.mocked(fetchProfiles).mockResolvedValue([aProfile()]);
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [aProfile()], chosenProfileId: aProfile().id });
});

describe('TheProfile', () => {
  it('saves a new name once somebody presses Save', async () => {
    jest.mocked(saveProfile).mockResolvedValue(true);
    const drawn = await render(<TheProfile />, { wrapper: CacheScope });
    const name = await drawn.findByLabelText('Name');

    await userEvent.clear(name);
    await userEvent.type(name, 'Daniel');
    await userEvent.press(drawn.getByText('Save'));

    expect(saveProfile).toHaveBeenCalledWith(
      aProfile().id,
      'Daniel',
      aProfile().colour,
      aProfile().avatar,
      aProfile().askStillWatchingAfter,
      undefined,
      aProfile().prefersBestCopy,
      undefined,
      undefined,
      aProfile().showsSeasonalRows,
      aProfile().skipsIntros,
    );
  });

  it('saves turning the seasonal rows off once somebody presses Save', async () => {
    jest.mocked(saveProfile).mockResolvedValue(true);
    const drawn = await render(<TheProfile part="playback" />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByLabelText('Seasonal rows'), 'valueChange', false);
    await userEvent.press(drawn.getByText('Save'));

    expect(saveProfile).toHaveBeenCalledWith(
      aProfile().id,
      aProfile().name,
      aProfile().colour,
      aProfile().avatar,
      aProfile().askStillWatchingAfter,
      undefined,
      aProfile().prefersBestCopy,
      undefined,
      undefined,
      false,
      aProfile().skipsIntros,
    );
  });

  it('offers no seasonal rows switch on a server too old to have them', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    const drawn = await render(<TheProfile part="playback" />, { wrapper: CacheScope });

    await drawn.findByText('While watching');

    expect(drawn.queryByLabelText('Seasonal rows')).toBeNull();
  });

  it('saves choosing to skip intros once somebody presses Save', async () => {
    jest.mocked(saveProfile).mockResolvedValue(true);
    const drawn = await render(<TheProfile part="playback" />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByLabelText('Skip intros automatically'), 'valueChange', true);
    await userEvent.press(drawn.getByText('Save'));

    expect(saveProfile).toHaveBeenCalledWith(
      aProfile().id,
      aProfile().name,
      aProfile().colour,
      aProfile().avatar,
      aProfile().askStillWatchingAfter,
      undefined,
      aProfile().prefersBestCopy,
      undefined,
      undefined,
      aProfile().showsSeasonalRows,
      true,
    );
  });

  it('offers no choice about intros on a server too old to keep it', async () => {
    jest.mocked(useServerHas).mockImplementation((feature) => feature !== 'playback.skipsIntros');
    const drawn = await render(<TheProfile part="playback" />, { wrapper: CacheScope });

    await drawn.findByText('While watching');

    expect(drawn.queryByLabelText('Skip intros automatically')).toBeNull();
  });
});
