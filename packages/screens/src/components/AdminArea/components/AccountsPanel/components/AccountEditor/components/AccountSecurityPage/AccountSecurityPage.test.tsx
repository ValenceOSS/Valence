import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Account } from '@ValenceContracts/schemas/Account';
import type { IssuedSetupLink } from '@ValenceContracts/schemas/SetupLink';
import type { SetupLinkSectionProps } from '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/SetupLinkSection/SetupLinkSection.types';
import type { AccountPasswordDialogProps } from '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountPasswordDialog/AccountPasswordDialog.types';
import { AccountSecurityPage } from './AccountSecurityPage';

vi.mock(
  '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/SetupLinkSection/SetupLinkSection',
  () => ({
    SetupLinkSection: ({ account, held, canEmail, onHeld, onChanged }: SetupLinkSectionProps) => (
      <section aria-label={`Setup link for ${account.name}`}>
        <p>{held === null ? 'No link held' : held.url}</p>
        <p>{canEmail ? 'Links can be emailed' : 'Links cannot be emailed'}</p>
        <button
          type="button"
          onClick={() => {
            onHeld(null);
            void onChanged();
          }}
        >
          Stop the link
        </button>
      </section>
    ),
  }),
);
vi.mock(
  '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountPasswordDialog/AccountPasswordDialog',
  () => ({
    AccountPasswordDialog: ({ accountId, isOpen, onClose }: AccountPasswordDialogProps) =>
      isOpen ? (
        <section aria-label={`New password for ${accountId}`}>
          <button type="button" onClick={onClose}>
            Done
          </button>
        </section>
      ) : null,
  }),
);

const LINK: IssuedSetupLink = {
  url: 'https://valence.example/welcome/abc',
  expiresAt: '2099-01-01T00:00:00.000Z',
};

const ACCOUNT: Account = {
  id: 'usr-1',
  name: 'Dan',
  username: 'dan',
  email: 'dan@valence.local',
  discordId: null,
  canSignIn: true,
  lastSignedInAt: null,
  setup: { state: 'none', expiresAt: null },
  createdAt: '2026-08-01T00:00:00.000Z',
  isBanned: false,
  banReason: null,
  position: null,
  isAdministrator: false,
  face: null,
  profile: null,
  roles: [],
};

/**
 * Draws the page for Dan's account, with what it tells its caller standing in.
 *
 * @param props - Any link held, whether email is on, and whether passwords may be set.
 * @returns What it tells its caller.
 */
const draw = (
  props: { held?: IssuedSetupLink | null; canEmail?: boolean; mayManage?: boolean } = {},
) => {
  const told = {
    onHeld: vi.fn(),
    onChanged: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  };

  render(
    <AccountSecurityPage
      account={ACCOUNT}
      held={props.held ?? null}
      canEmail={props.canEmail ?? false}
      mayManage={props.mayManage ?? true}
      {...told}
    />,
  );

  return told;
};

describe('AccountSecurityPage', () => {
  it('shows the account’s setup link, with the link held and whether it can be emailed', () => {
    draw({ held: LINK, canEmail: true });

    const section = screen.getByRole('region', { name: 'Setup link for Dan' });

    expect(within(section).getByText(LINK.url)).toBeInTheDocument();
    expect(within(section).getByText('Links can be emailed')).toBeInTheDocument();
  });

  it('passes on what its setup link says was made or stopped', async () => {
    const told = draw({ held: LINK });

    await userEvent.click(screen.getByRole('button', { name: 'Stop the link' }));

    expect(told.onHeld).toHaveBeenCalledWith(null);
    expect(told.onChanged).toHaveBeenCalledTimes(1);
  });

  it('offers a new password, and says it signs the account out everywhere', () => {
    draw();

    expect(screen.getByText('Password')).toBeInTheDocument();
    expect(screen.getByText(/Signs this account out on every device/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Set a password' })).toBeInTheDocument();
  });

  it('asks for the new password in a dialog of its own', async () => {
    draw();

    expect(
      screen.queryByRole('region', { name: 'New password for usr-1' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Set a password' }));

    expect(screen.getByRole('region', { name: 'New password for usr-1' })).toBeInTheDocument();
  });

  it('puts the password dialog away once it is done', async () => {
    draw();

    await userEvent.click(screen.getByRole('button', { name: 'Set a password' }));
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));

    expect(
      screen.queryByRole('region', { name: 'New password for usr-1' }),
    ).not.toBeInTheDocument();
  });

  it('says why no password can be set by somebody who may not manage accounts', () => {
    draw({ mayManage: false });

    expect(screen.queryByRole('button', { name: 'Set a password' })).not.toBeInTheDocument();
    expect(screen.getByText(/permission to reset passwords/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Setup link for Dan' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountSecurityPage.displayName).toBe('AccountSecurityPage');
  });
});
