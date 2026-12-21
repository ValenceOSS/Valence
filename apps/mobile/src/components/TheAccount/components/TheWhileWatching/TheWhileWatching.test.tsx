import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchProfiles } from '@ValenceClient/profiles/fetchProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { TheWhileWatching } from './TheWhileWatching';

const change = jest.fn<Promise<boolean>, Parameters<ReturnType<typeof useProfileChange>>>();

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/about/useServerHas');
jest.mock('@ValenceClient/linking/useHasLinkedServers');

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
  jest.mocked(useHasLinkedServers).mockReturnValue(true);
  installPlatform(aFakePlatform());
  jest.mocked(fetchProfiles).mockResolvedValue([aProfile()]);
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [aProfile()], chosenProfileId: aProfile().id });
});

describe('TheWhileWatching', () => {
  it('keeps choosing to skip intros the moment it is switched, with no Save to press', async () => {
    const drawn = await render(<TheWhileWatching />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByLabelText('Skip intros automatically'), 'valueChange', true);

    expect(change).toHaveBeenCalledWith({ skipsIntros: true });
    expect(drawn.queryByText('Save')).toBeNull();
  });

  it('keeps preferring the best copy the moment it is switched', async () => {
    const drawn = await render(<TheWhileWatching />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByLabelText('Prefer the best version'), 'valueChange', true);

    expect(change).toHaveBeenCalledWith({ prefersBestCopy: true });
  });

  it('keeps how often to ask whether anybody is still watching, or never', async () => {
    const drawn = await render(<TheWhileWatching />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByText('Never'));

    expect(change).toHaveBeenCalledWith({ askStillWatchingAfter: 0 });
  });

  it('says a choice was not kept', async () => {
    change.mockResolvedValue(false);

    const drawn = await render(<TheWhileWatching />, { wrapper: CacheScope });

    await fireEvent(await drawn.findByLabelText('Prefer the best version'), 'valueChange', true);

    expect(await drawn.findByText('Couldn’t save your changes.')).toBeTruthy();
  });

  it('offers no choice about intros on a server too old to keep it', async () => {
    jest.mocked(useServerHas).mockImplementation((feature) => feature !== 'playback.skipsIntros');
    const drawn = await render(<TheWhileWatching />, { wrapper: CacheScope });

    await drawn.findByText('Ask if you’re still watching');

    expect(drawn.queryByLabelText('Skip intros automatically')).toBeNull();
  });

  it('offers no preferring the best version where there is no linked server', async () => {
    jest.mocked(useHasLinkedServers).mockReturnValue(false);
    const drawn = await render(<TheWhileWatching />, { wrapper: CacheScope });

    await drawn.findByText('Ask if you’re still watching');

    expect(drawn.queryByLabelText('Prefer the best version')).toBeNull();
    expect(drawn.getByLabelText('Skip intros automatically')).toBeTruthy();
  });

  it('leaves the seasonal rows to the home page', async () => {
    const drawn = await render(<TheWhileWatching />, { wrapper: CacheScope });

    await drawn.findByText('Ask if you’re still watching');

    expect(drawn.queryByLabelText('Seasonal rows')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheWhileWatching.displayName).toBe('TheWhileWatching');
  });
});
