import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchProfiles } from '@ValenceClient/profiles/fetchProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { TheSeasonalRows } from './TheSeasonalRows';

const change = jest.fn<Promise<boolean>, Parameters<ReturnType<typeof useProfileChange>>>();

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/profiles/useProfileChange');

jest.mock('@ValenceClient/profiles/fetchProfiles', () => ({
  ...jest.requireActual<object>('@ValenceClient/profiles/fetchProfiles'),
  fetchProfiles: jest.fn(),
}));

beforeEach(() => {
  change.mockReset();
  change.mockResolvedValue(true);
  jest.mocked(useProfileChange).mockReturnValue(change);
  jest.mocked(useServerHas).mockReturnValue(true);
  installPlatform(aFakePlatform());
  jest.mocked(fetchProfiles).mockResolvedValue([aProfile()]);
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [aProfile()], chosenProfileId: aProfile().id });
});

describe('TheSeasonalRows', () => {
  it('keeps turning the seasonal rows off the moment it is switched', async () => {
    const drawn = await render(<TheSeasonalRows />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByLabelText('Seasonal rows'), 'valueChange', false);

    expect(change).toHaveBeenCalledWith({ showsSeasonalRows: false });
  });

  it('says the switch was not kept', async () => {
    change.mockResolvedValue(false);

    const drawn = await render(<TheSeasonalRows />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByLabelText('Seasonal rows'), 'valueChange', false);

    expect(await drawn.findByText('Couldn’t save your changes.')).toBeTruthy();
  });

  it('draws nothing on a server too old to have seasonal rows', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);

    const drawn = await render(<TheSeasonalRows />, { wrapper: CacheScope });

    await waitFor(() => {
      expect(fetchProfileList).toHaveBeenCalled();
    });
    expect(drawn.queryByLabelText('Seasonal rows')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheSeasonalRows.displayName).toBe('TheSeasonalRows');
  });
});
