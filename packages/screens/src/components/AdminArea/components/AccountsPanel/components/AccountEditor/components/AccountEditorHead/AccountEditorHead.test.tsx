import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Account } from '@ValenceContracts/schemas/Account';
import { AccountEditorHead } from './AccountEditorHead';

const NOW = Date.UTC(2026, 9, 2);

/**
 * An account an administrator might open, with whatever differs for the test.
 *
 * @param changes - What differs.
 * @returns The account.
 */
const anAccount = (changes: Partial<Account> = {}): Account => ({
  id: 'account-1',
  name: 'Ada',
  username: null,
  email: null,
  discordId: null,
  createdAt: '2026-03-15T12:00:00.000Z',
  isBanned: false,
  banReason: null,
  position: null,
  isAdministrator: false,
  face: null,
  roles: [],
  canSignIn: true,
  lastSignedInAt: null,
  setup: { state: 'none', expiresAt: null },
  ...changes,
});

describe('AccountEditorHead', () => {
  it('names the account, says where it stands, and since when it has been watching', () => {
    render(
      <AccountEditorHead
        account={anAccount()}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText(/^Watching since .*2026$/)).toBeInTheDocument();
  });

  it('draws the first letter of a name with no face of its own', () => {
    render(
      <AccountEditorHead
        account={anAccount()}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('marks an account that administers the server', () => {
    render(
      <AccountEditorHead
        account={anAccount({ isAdministrator: true })}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('does not mark one that does not', () => {
    render(
      <AccountEditorHead
        account={anAccount()}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
  });

  it('says a banned account is banned, leaving why to the page about it', () => {
    render(
      <AccountEditorHead
        account={anAccount({ isBanned: true, banReason: 'Shared their password.' })}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.getByText('banned')).toBeInTheDocument();
    expect(screen.queryByText('Shared their password.')).not.toBeInTheDocument();
  });

  it('says an account is waiting to be set up, without how long its link has left', () => {
    render(
      <AccountEditorHead
        account={anAccount({
          canSignIn: false,
          setup: { state: 'waiting', expiresAt: '2026-10-08T12:00:00.000Z' },
        })}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.getByText('Waiting for setup')).toBeInTheDocument();
    expect(screen.queryByText('Link expires in 6 days')).not.toBeInTheDocument();
  });

  it('changes the face when it is pressed, where it may be changed', async () => {
    const onChangeFace = vi.fn<() => void>();

    render(
      <AccountEditorHead
        account={anAccount()}
        now={NOW}
        isSendingFace={false}
        onChangeFace={onChangeFace}
      />,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'Change picture' }));

    expect(onChangeFace).toHaveBeenCalledOnce();
  });

  it('offers no way to change the face where it may not be changed', () => {
    render(
      <AccountEditorHead
        account={anAccount()}
        now={NOW}
        isSendingFace={false}
        onChangeFace={null}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Change picture' })).not.toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('shows the face busy while a new one is on its way', () => {
    render(
      <AccountEditorHead account={anAccount()} now={NOW} isSendingFace onChangeFace={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: 'Change picture' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountEditorHead.displayName).toBe('AccountEditorHead');
  });
});
