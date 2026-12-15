import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAccountPassword } from '@ValenceClient/admin/fetchAccounts';
import { AccountPasswordDialog } from './AccountPasswordDialog';

const notify = vi.hoisted(() => ({ worked: vi.fn(), failed: vi.fn() }));

vi.mock('@ValenceUI/notify', () => ({ notify }));
vi.mock('@ValenceClient/admin/fetchAccounts', () => ({ resetAccountPassword: vi.fn() }));

const onClose = vi.fn<() => void>();

/**
 * Draws the dialog for one account.
 *
 * @param isOpen - Whether it is showing.
 */
const draw = (isOpen = true) => {
  render(<AccountPasswordDialog accountId="usr_1" isOpen={isOpen} onClose={onClose} />);
};

/**
 * The field the new password is typed into.
 *
 * @returns The field.
 */
const theField = () => screen.getByLabelText('New password');

beforeEach(() => {
  notify.worked.mockReset();
  notify.failed.mockReset();
  onClose.mockReset();
  vi.mocked(resetAccountPassword).mockReset().mockResolvedValue(null);
});

describe('AccountPasswordDialog', () => {
  it('asks whether to reset the account’s password, and says what that does', () => {
    draw();

    expect(
      screen.getByRole('dialog', { name: 'Reset this account’s password?' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'This account will be signed out on every device and must sign in again with the new password.',
      ),
    ).toBeInTheDocument();
  });

  it('is shut while it is not open', () => {
    draw(false);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('gives the account the password typed, says so and closes', async () => {
    const user = userEvent.setup();

    draw();

    await user.type(theField(), 'a-long-enough-password');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
    expect(resetAccountPassword).toHaveBeenCalledWith('usr_1', 'a-long-enough-password');
    expect(notify.worked).toHaveBeenCalledWith('Password reset.');
  });

  it('will not send a password shorter than the shortest allowed, and says so', async () => {
    const user = userEvent.setup();

    draw();

    await user.type(theField(), 'too-short');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('At least 10 characters.');
    expect(resetAccountPassword).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('sends a password exactly as long as the shortest allowed', async () => {
    const user = userEvent.setup();

    draw();

    await user.type(theField(), '0123456789');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    await waitFor(() => {
      expect(resetAccountPassword).toHaveBeenCalledWith('usr_1', '0123456789');
    });
  });

  it('says why the server would not take the password, and stays open', async () => {
    vi.mocked(resetAccountPassword).mockResolvedValue({ message: 'That password is too common.' });

    const user = userEvent.setup();

    draw();

    await user.type(theField(), 'a-long-enough-password');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByText('That password is too common.')).toBeInTheDocument();
    expect(notify.worked).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(theField()).toHaveValue('a-long-enough-password');
  });

  it('closes without sending anything when cancelled, emptying the field', async () => {
    const user = userEvent.setup();

    draw();

    await user.type(theField(), 'half-typed');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(resetAccountPassword).not.toHaveBeenCalled();
    expect(theField()).toHaveValue('');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountPasswordDialog.displayName).toBe('AccountPasswordDialog');
  });
});
