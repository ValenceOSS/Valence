import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { HomeSettings } from './HomeSettings';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: vi.fn() }));
vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: vi.fn() }));
vi.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: vi.fn() }));
vi.mock('@ValenceScreens/components/AccountArea/components/HomePanel/HomePanel', () => ({
  HomePanel: () => <p>libraries and genres</p>,
}));
vi.mock(
  '@ValenceScreens/components/AccountArea/components/PluginHomeRowsPanel/PluginHomeRowsPanel',
  () => ({ PluginHomeRowsPanel: () => <p>plugin rows</p> }),
);

const change = vi.fn<(part: ProfileChange) => Promise<boolean>>();

/**
 * Has the profile watching read as the one given.
 *
 * @param profile - The profile watching.
 */
const watching = (profile: ViewerProfile): void => {
  vi.mocked(fetchProfileList).mockResolvedValue({
    profiles: [profile],
    chosenProfileId: profile.id,
  });
};

/**
 * Draws the settings and waits for the profile watching to be read into them.
 *
 * @returns The seasonal rows switch.
 */
const drawn = async (): Promise<HTMLElement> => {
  renderInAnAddress(<HomeSettings />);

  const seasonal = screen.getByRole('switch', { name: 'Seasonal rows' });

  await waitFor(() => {
    expect(seasonal).not.toHaveAttribute('aria-disabled', 'true');
  });

  return seasonal;
};

beforeEach(() => {
  notify.failed.mockReset();
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
  vi.mocked(useServerHas)
    .mockReset()
    .mockImplementation((feature) => feature === 'home.leavesOut');
  vi.mocked(fetchProfileList).mockReset();
  watching(aViewerProfile({ id: 'dan', showsSeasonalRows: true }));
});

describe('HomeSettings', () => {
  it('turns the seasonal rows off the moment their switch is pressed', async () => {
    const user = userEvent.setup();
    const seasonal = await drawn();

    expect(seasonal).toBeChecked();

    await user.click(seasonal);

    expect(change).toHaveBeenCalledWith({ showsSeasonalRows: false });
  });

  it('turns the seasonal rows back on where they were off', async () => {
    const user = userEvent.setup();

    watching(aViewerProfile({ id: 'dan', showsSeasonalRows: false }));

    const seasonal = await drawn();

    expect(seasonal).not.toBeChecked();

    await user.click(seasonal);

    expect(change).toHaveBeenCalledWith({ showsSeasonalRows: true });
  });

  it('says so where the seasonal rows could not be saved', async () => {
    const user = userEvent.setup();

    change.mockResolvedValue(false);

    await user.click(await drawn());

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Couldn’t save your changes.');
    });
  });

  it('offers the libraries and genres to leave out where the server can leave them out', async () => {
    await drawn();

    expect(screen.getByText('libraries and genres')).toBeInTheDocument();
  });

  it('offers no libraries or genres to leave out where the server cannot', async () => {
    vi.mocked(useServerHas).mockReturnValue(false);

    await drawn();

    expect(screen.queryByText('libraries and genres')).not.toBeInTheDocument();
  });

  it('offers the rows plugins add either way', async () => {
    vi.mocked(useServerHas).mockReturnValue(false);

    await drawn();

    expect(screen.getByText('plugin rows')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomeSettings.displayName).toBe('HomeSettings');
  });
});
