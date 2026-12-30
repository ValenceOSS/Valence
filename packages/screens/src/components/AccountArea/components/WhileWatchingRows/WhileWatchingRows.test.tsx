import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { STILL_WATCHING_OFF } from '@ValenceContracts/schemas/StillWatching';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { WhileWatchingRows } from './WhileWatchingRows';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: vi.fn() }));
vi.mock('@ValenceClient/linking/useHasLinkedServers', () => ({ useHasLinkedServers: vi.fn() }));
vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: vi.fn() }));
vi.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: vi.fn() }));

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
 * Draws the rows and waits for the profile watching to be read into them.
 *
 * @returns The switch for preferring the best copy.
 */
const drawn = async (): Promise<HTMLElement> => {
  renderInAnAddress(<WhileWatchingRows />);

  const bestCopy = screen.getByRole('switch', { name: 'Prefer the best version' });

  await waitFor(() => {
    expect(bestCopy).not.toHaveAttribute('aria-disabled', 'true');
  });

  return bestCopy;
};

beforeEach(() => {
  notify.failed.mockReset();
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
  vi.mocked(useServerHas)
    .mockReset()
    .mockImplementation((feature) => feature === 'playback.skipsIntros');
  vi.mocked(useHasLinkedServers).mockReset().mockReturnValue(true);
  vi.mocked(fetchProfileList).mockReset();
  watching(
    aViewerProfile({
      id: 'dan',
      askStillWatchingAfter: 4,
      prefersBestCopy: false,
      skipsIntros: false,
      showsOnScreen: true,
    }),
  );
});

describe('WhileWatchingRows', () => {
  it('sends how many episodes play before asking the moment one is pressed', async () => {
    const user = userEvent.setup();

    await drawn();

    await user.click(
      within(
        screen.getAllByRole('group', { name: 'Ask if you’re still watching' })[0] ?? document.body,
      ).getByRole('button', { name: '2' }),
    );

    expect(change).toHaveBeenCalledWith({ askStillWatchingAfter: 2 });
  });

  it('sends that it should never ask when Never is pressed', async () => {
    const user = userEvent.setup();

    await drawn();

    await user.click(
      within(
        screen.getAllByRole('group', { name: 'Ask if you’re still watching' })[0] ?? document.body,
      ).getByRole('button', { name: 'Never' }),
    );

    expect(change).toHaveBeenCalledWith({ askStillWatchingAfter: STILL_WATCHING_OFF });
  });

  it('sends the opposite of preferring the best copy when its switch is pressed', async () => {
    const user = userEvent.setup();
    const bestCopy = await drawn();

    expect(bestCopy).not.toBeChecked();

    await user.click(bestCopy);

    expect(change).toHaveBeenCalledWith({ prefersBestCopy: true });
  });

  it('sends that intros are skipped when its switch is pressed', async () => {
    const user = userEvent.setup();

    await drawn();

    await user.click(screen.getByRole('switch', { name: 'Skip intros automatically' }));

    expect(change).toHaveBeenCalledWith({ skipsIntros: true });
  });

  it('sends that intros are no longer skipped where they were', async () => {
    const user = userEvent.setup();

    watching(aViewerProfile({ id: 'dan', skipsIntros: true }));
    await drawn();

    const skips = screen.getByRole('switch', { name: 'Skip intros automatically' });

    await waitFor(() => {
      expect(skips).toBeChecked();
    });

    await user.click(skips);

    expect(change).toHaveBeenCalledWith({ skipsIntros: false });
  });

  it('offers no preferring the best version where there is no linked server', async () => {
    vi.mocked(useHasLinkedServers).mockReturnValue(false);
    renderInAnAddress(<WhileWatchingRows />);

    expect(
      await screen.findByRole('switch', { name: 'Skip intros automatically' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('switch', { name: 'Prefer the best version' }),
    ).not.toBeInTheDocument();
  });

  it('offers no intro skipping where the server cannot skip intros', async () => {
    vi.mocked(useServerHas).mockReturnValue(false);

    await drawn();

    expect(
      screen.queryByRole('switch', { name: 'Skip intros automatically' }),
    ).not.toBeInTheDocument();
  });

  it('offers no intro skipping before the server has said what it can do', async () => {
    vi.mocked(useServerHas).mockReturnValue(null);

    await drawn();

    expect(
      screen.queryByRole('switch', { name: 'Skip intros automatically' }),
    ).not.toBeInTheDocument();
  });

  it('says so where a change could not be saved', async () => {
    const user = userEvent.setup();

    change.mockResolvedValue(false);

    await user.click(await drawn());

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Couldn’t save your changes.');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(WhileWatchingRows.displayName).toBe('WhileWatchingRows');
  });
});
