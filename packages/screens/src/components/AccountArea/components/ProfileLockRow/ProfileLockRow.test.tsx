import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import type { ProfilePinDialogProps } from '@ValenceScreens/components/ProfilePinDialog/ProfilePinDialog.types';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ProfileLockRow } from './ProfileLockRow';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: vi.fn() }));
vi.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: vi.fn() }));
vi.mock('@ValenceScreens/components/ProfilePinDialog/ProfilePinDialog', () => ({
  ProfilePinDialog: ({ isOpen, name, onSave }: ProfilePinDialogProps) =>
    isOpen ? (
      <Button
        onClick={() => {
          void onSave('2468');
        }}
      >
        {`Keep 2468 for ${name}`}
      </Button>
    ) : null,
}));

/**
 * Has the profile watching read as it is given.
 *
 * @param hasPin - Whether it has a PIN.
 */
const watching = (hasPin: boolean) => {
  vi.mocked(fetchProfileList).mockResolvedValue({
    profiles: [aViewerProfile({ id: 'dan', name: 'Dan', hasPin })],
    chosenProfileId: 'dan',
  });
};

beforeEach(() => {
  notify.failed.mockReset();
  vi.mocked(fetchProfileList).mockReset();
  vi.mocked(changeProfiles).mockReset().mockResolvedValue(null);
});

describe('ProfileLockRow', () => {
  it('offers to set a PIN on a profile without one', async () => {
    watching(false);
    renderInAnAddress(<ProfileLockRow />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Set a PIN' })).toBeEnabled();
    });
    expect(screen.queryByRole('button', { name: 'Remove the PIN' })).not.toBeInTheDocument();
  });

  it('keeps the PIN chosen on the profile watching', async () => {
    watching(false);
    renderInAnAddress(<ProfileLockRow />);

    await userEvent.click(await screen.findByRole('button', { name: 'Set a PIN' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep 2468 for Dan' }));

    expect(changeProfiles).toHaveBeenCalledWith({
      path: '/dan/pin',
      method: 'PUT',
      body: { pin: '2468' },
    });
  });

  it('offers to change or remove a PIN the profile already has', async () => {
    watching(true);
    renderInAnAddress(<ProfileLockRow />);

    expect(await screen.findByRole('button', { name: 'Change the PIN' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove the PIN' })).toBeInTheDocument();
  });

  it('asks before taking the PIN off, then takes it off', async () => {
    watching(true);
    renderInAnAddress(<ProfileLockRow />);

    await userEvent.click(await screen.findByRole('button', { name: 'Remove the PIN' }));

    expect(changeProfiles).not.toHaveBeenCalled();

    const asked = await screen.findByRole('alertdialog', { name: 'Remove Dan’s PIN?' });

    await userEvent.click(within(asked).getByRole('button', { name: 'Remove the PIN' }));

    expect(changeProfiles).toHaveBeenCalledWith({
      path: '/dan/pin',
      method: 'PUT',
      body: { pin: null },
    });
  });

  it('says so when the PIN could not be kept', async () => {
    watching(false);
    vi.mocked(changeProfiles).mockResolvedValue('Valence could not be reached.');
    renderInAnAddress(<ProfileLockRow />);

    await userEvent.click(await screen.findByRole('button', { name: 'Set a PIN' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep 2468 for Dan' }));

    expect(notify.failed).toHaveBeenCalledWith('Valence could not be reached.');
  });

  it('names itself for React DevTools', () => {
    expect(ProfileLockRow.displayName).toBe('ProfileLockRow');
  });
});
