import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import { letGoOfTheProfile } from '@ValenceClient/profiles/letGoOfTheProfile';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { SwitchProfileDialog } from './SwitchProfileDialog';

vi.mock('@ValenceClient/profiles/chooseProfile', () => ({ chooseProfile: vi.fn() }));
vi.mock('@ValenceClient/profiles/letGoOfTheProfile', () => ({
  letGoOfTheProfile: vi.fn(() => Promise.resolve()),
}));

const SAM = aViewerProfile({ id: 'sam', name: 'Sam', isOwner: false, hasPin: true });

/**
 * Draws the dialog switching to Sam, and types a PIN into it.
 *
 * @param onClose - Told it was put away.
 * @returns The user typing.
 */
const typeAPin = async (onClose = vi.fn()) => {
  render(<SwitchProfileDialog profile={SAM} onClose={onClose} />, { wrapper: CacheScope });

  const actor = userEvent.setup();

  await actor.type(screen.getByLabelText('PIN'), '1234');
  await actor.click(screen.getByRole('button', { name: 'Continue' }));

  return actor;
};

beforeEach(() => {
  vi.mocked(chooseProfile).mockReset();
  vi.mocked(letGoOfTheProfile).mockClear();
});

describe('SwitchProfileDialog', () => {
  it('draws nothing while nobody is being switched to', () => {
    render(<SwitchProfileDialog profile={null} onClose={vi.fn()} />, { wrapper: CacheScope });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('switches over in place once the PIN is right', async () => {
    const onClose = vi.fn();

    vi.mocked(chooseProfile).mockResolvedValue({ kind: 'chosen', profile: SAM });
    await typeAPin(onClose);

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(chooseProfile).toHaveBeenNthCalledWith(1, 'sam', { pin: '1234' }, true);
    expect(letGoOfTheProfile).toHaveBeenCalledTimes(1);
    expect(chooseProfile).toHaveBeenLastCalledWith('sam', { pin: '1234' });
  });

  it('says so and stays open when the PIN is wrong, letting go of nothing', async () => {
    const onClose = vi.fn();

    vi.mocked(chooseProfile).mockResolvedValue({ kind: 'needsPin', reason: null });
    await typeAPin(onClose);

    expect(await screen.findByText('That isn’t the right PIN.')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(chooseProfile).toHaveBeenCalledTimes(1);
    expect(letGoOfTheProfile).not.toHaveBeenCalled();
  });

  it('asks for a new PIN, twice, where the profile turns out to need one', async () => {
    vi.mocked(chooseProfile).mockResolvedValue({ kind: 'needsNewPin', reason: 'Choose one.' });
    await typeAPin();

    expect(await screen.findByLabelText('New PIN')).toBeInTheDocument();
    expect(screen.getByLabelText('Type the PIN again')).toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  });

  it('asks the account’s password and a new PIN of a profile that needs one, and switches', async () => {
    const onClose = vi.fn();
    const sam = aViewerProfile({ id: 'sam', name: 'Sam', isOwner: false, needsAPin: true });

    vi.mocked(chooseProfile).mockResolvedValue({ kind: 'chosen', profile: sam });
    render(<SwitchProfileDialog profile={sam} onClose={onClose} />, { wrapper: CacheScope });

    const actor = userEvent.setup();

    await actor.type(screen.getByLabelText('Password'), 'secret');
    await actor.type(screen.getByLabelText('New PIN'), '2468');
    await actor.type(screen.getByLabelText('Type the PIN again'), '2468');
    await actor.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(chooseProfile).toHaveBeenCalledWith('sam', { password: 'secret', newPin: '2468' });
  });

  it('shows a refused password under the password, not under the PIN typed again', async () => {
    const sam = aViewerProfile({ id: 'sam', name: 'Sam', isOwner: false, needsAPin: true });

    vi.mocked(chooseProfile).mockResolvedValue({
      kind: 'needsPassword',
      reason: 'That password isn’t right.',
    });
    render(<SwitchProfileDialog profile={sam} onClose={vi.fn()} />, { wrapper: CacheScope });

    const actor = userEvent.setup();

    await actor.type(screen.getByLabelText('Password'), 'wrong');
    await actor.type(screen.getByLabelText('New PIN'), '2468');
    await actor.type(screen.getByLabelText('Type the PIN again'), '2468');
    await actor.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText('That password isn’t right.')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getAllByText('That password isn’t right.')).toHaveLength(1);
  });

  it('waits for the new PIN to be typed the same twice', async () => {
    const sam = aViewerProfile({ id: 'sam', name: 'Sam', isOwner: false, needsAPin: true });

    render(<SwitchProfileDialog profile={sam} onClose={vi.fn()} />, { wrapper: CacheScope });

    const actor = userEvent.setup();

    await actor.type(screen.getByLabelText('Password'), 'secret');
    await actor.type(screen.getByLabelText('New PIN'), '2468');
    await actor.type(screen.getByLabelText('Type the PIN again'), '2469');

    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    expect(screen.getByText('Those PINs don’t match.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SwitchProfileDialog.displayName).toBe('SwitchProfileDialog');
  });
});
