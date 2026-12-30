import { screen, waitFor, within } from '@testing-library/react';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountsPanel } from './AccountsPanel';
import type { Account } from '@ValenceClient/admin/fetchAccounts';
import type { AccountEditorProps } from '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/AccountEditor.types';

const accountMocks = vi.hoisted(() => ({
  fetchAccounts: vi.fn<() => Promise<Account[]>>(),
  inviteAccount: vi.fn(),
  banAccount: vi.fn(),
  unbanAccount: vi.fn(),
  removeAccount: vi.fn(),
}));

vi.mock('@ValenceClient/admin/fetchAccounts', () => accountMocks);

const reach = vi.hoisted(() => ({ outOfReach: new Array<string>() }));

const linkMocks = vi.hoisted(() => ({
  canEmailSetupLinks: false,
  issueSetupLink: vi.fn(),
  emailSetupLink: vi.fn(),
  revokeSetupLink: vi.fn(),
}));

vi.mock('@ValenceClient/admin/fetchAccountList', () => ({
  fetchAccountList: async () => ({
    accounts: await accountMocks.fetchAccounts(),
    canEmailSetupLinks: linkMocks.canEmailSetupLinks,
    outOfReach: reach.outOfReach,
  }),
}));
vi.mock('@ValenceClient/admin/issueSetupLink', () => ({
  issueSetupLink: linkMocks.issueSetupLink,
}));
vi.mock('@ValenceClient/admin/emailSetupLink', () => ({
  emailSetupLink: linkMocks.emailSetupLink,
}));
vi.mock('@ValenceClient/admin/revokeSetupLink', () => ({
  revokeSetupLink: linkMocks.revokeSetupLink,
}));
vi.mock('@ValenceClient/admin/isUsernameAvailable', () => ({
  isUsernameAvailable: () => Promise.resolve(true),
}));

const granted = vi.hoisted(() => ({ withheld: new Set<string>() }));

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({
    may: (permission: string) => !granted.withheld.has(permission),
    mayAdminister: false,
    isDemo: false,
    isLoading: false,
  }),
}));

const notify = vi.hoisted(() => ({ failed: vi.fn(), worked: vi.fn() }));

vi.mock('@ValenceUI/notify', () => ({ notify }));
vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceLabs/core/components/Toast/worked', () => ({ worked: notify.worked }));

const mocks = vi.hoisted(() => ({
  fetchRoles: vi.fn(),
  fetchAccountPermissions: vi.fn(),
}));

vi.mock('@ValenceClient/admin/fetchRoles', () => mocks);

vi.mock(
  '@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/AccountEditor',
  () => ({
    AccountEditor: ({
      account,
      page,
      onPage,
      onClose,
      held,
      isOutOfReach,
      roles,
      onChanged,
      onBan,
      onLetBackIn,
    }: AccountEditorProps) =>
      account === null ? null : (
        <section aria-label={`Editing ${account.name}`}>
          <p>{`On the ${page} page`}</p>
          <p>{held === null ? 'No link held' : held.url}</p>
          <p>{`${roles.length} roles to give`}</p>
          <p>{isOutOfReach ? 'Out of reach' : 'Within reach'}</p>
          <button
            type="button"
            onClick={() => {
              onPage('roles');
            }}
          >
            Show roles
          </button>
          <button type="button" onClick={onClose}>
            Close the editor
          </button>
          <button
            type="button"
            onClick={() => {
              void onChanged();
            }}
          >
            Say something changed
          </button>
          <button
            type="button"
            onClick={() => {
              onBan(account);
            }}
          >
            Ban from the editor
          </button>
          <button
            type="button"
            onClick={() => {
              onLetBackIn(account);
            }}
          >
            Unban from the editor
          </button>
        </section>
      ),
  }),
);

const LINK = { url: 'https://valence.example/welcome/abc', expiresAt: '2099-01-01T00:00:00.000Z' };

const account = (overrides: Partial<Account> = {}): Account => ({
  id: 'usr_1',
  name: 'Dan',
  username: 'dan',
  discordId: null,
  email: 'dan@valence.local',
  canSignIn: true,
  lastSignedInAt: null,
  setup: { state: 'none', expiresAt: null },
  createdAt: '',
  isBanned: false,
  banReason: null,
  position: 100,
  isAdministrator: false,
  face: null,
  roles: ['Member'],
  ...overrides,
});

const ACCOUNTS = [
  account(),
  account({ id: 'usr_2', name: 'Sam', email: 'sam@valence.local', position: null }),
];

const ADMINISTRATOR = {
  id: 'role_1',
  name: 'Administrator',
  position: 300,
  permissions: ['administrator'],
  color: null,
};

const MEMBER = {
  id: 'role_2',
  name: 'Member',
  position: 100,
  permissions: ['sharing.link'],
  color: null,
};

/**
 * Opens a row's action menu and chooses one of the things in it.
 */
const choose = async (user: ReturnType<typeof userEvent.setup>, name: string, action: RegExp) => {
  await user.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole('menuitem', { name: action }));
};

/**
 * Chooses something that has to be confirmed, and confirms it.
 */
const confirm = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  action: RegExp,
  answer: string,
) => {
  await choose(user, name, action);
  await user.click(await screen.findByRole('button', { name: answer }));
};

/**
 * Opens the dialog that adds somebody.
 */
const openInvite = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: /Add account/ }));
};

/**
 * Opens somebody's account in the editor from their name in the list.
 *
 * @returns The editor, as it stands in for the real one.
 */
const edit = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(await screen.findByRole('button', { name: `Edit ${name}` }));

  return screen.findByRole('region', { name: `Editing ${name}` });
};

describe('AccountsPanel', () => {
  beforeEach(() => {
    granted.withheld.clear();
    reach.outOfReach = [];
    notify.failed.mockReset();
    notify.worked.mockReset();

    for (const mock of [...Object.values(mocks), ...Object.values(accountMocks)]) {
      mock.mockReset();
    }

    accountMocks.fetchAccounts.mockResolvedValue(ACCOUNTS);
    accountMocks.inviteAccount.mockResolvedValue({
      kind: 'added',
      added: {
        account: account({ id: 'usr_3', name: 'Alex', canSignIn: false }),
        setupLink: LINK,
      },
    });
    linkMocks.canEmailSetupLinks = false;
    linkMocks.issueSetupLink.mockReset().mockResolvedValue({ kind: 'answered', value: LINK });
    linkMocks.emailSetupLink.mockReset().mockResolvedValue({ kind: 'answered', value: LINK });
    linkMocks.revokeSetupLink.mockReset().mockResolvedValue(null);
    accountMocks.banAccount.mockResolvedValue(null);
    accountMocks.unbanAccount.mockResolvedValue(null);
    accountMocks.removeAccount.mockResolvedValue(null);

    mocks.fetchRoles.mockResolvedValue({ roles: [ADMINISTRATOR, MEMBER], outOfReach: [] });
    mocks.fetchAccountPermissions.mockResolvedValue({
      roles: [MEMBER],
      overrides: [],
      effective: ['sharing.link'],
    });
  });

  it('lists everybody with an account', async () => {
    renderInAnAddress(<AccountsPanel />);

    expect(await screen.findByText('@dan · dan@valence.local')).toBeInTheDocument();
    expect(screen.getByText('@dan · sam@valence.local')).toBeInTheDocument();
  });

  it('lists them alphabetically by name to begin with, whatever order the server sent', async () => {
    accountMocks.fetchAccounts.mockResolvedValue([
      account({ id: 'usr_z', name: 'Zed', username: null, email: 'zed@valence.local' }),
      account({ id: 'usr_a', name: 'Ada', username: null, email: 'ada@valence.local' }),
      account({ id: 'usr_m', name: 'moss', username: null, email: 'moss@valence.local' }),
    ]);

    renderInAnAddress(<AccountsPanel />);

    await screen.findByText('ada@valence.local');

    const emails = screen.getAllByText(/@valence\.local/).map((cell) => cell.textContent ?? '');

    expect(emails).toEqual(['ada@valence.local', 'moss@valence.local', 'zed@valence.local']);
  });

  it('says when nobody has one', async () => {
    accountMocks.fetchAccounts.mockResolvedValue([]);

    renderInAnAddress(<AccountsPanel />);

    expect(await screen.findByText('There are no accounts yet.')).toBeInTheDocument();
  });

  it('asks the server for nobody until somebody is picked', async () => {
    renderInAnAddress(<AccountsPanel />);

    await screen.findByText('@dan · dan@valence.local');

    expect(mocks.fetchAccountPermissions).not.toHaveBeenCalled();
  });

  it('shows every role on the row, so a change is visible without opening it', async () => {
    accountMocks.fetchAccounts.mockResolvedValue([account({ roles: ['Manager', 'Member'] })]);

    renderInAnAddress(<AccountsPanel />);

    expect(await screen.findByText('Manager')).toBeInTheDocument();
    expect(screen.getByText('Member')).toBeInTheDocument();
  });

  it('marks each role with the colour that role was given, not by whether it is the administrator', async () => {
    mocks.fetchRoles.mockResolvedValue({
      roles: [
        { ...ADMINISTRATOR, color: '#E74C3C' },
        { ...MEMBER, color: '#206694' },
      ],
      outOfReach: [],
    });
    accountMocks.fetchAccounts.mockResolvedValue([
      account({ isAdministrator: true, roles: ['Administrator', 'Member', 'Manager'] }),
    ]);

    renderInAnAddress(<AccountsPanel />);

    await waitFor(() => {
      expect(screen.getByText('Administrator').firstElementChild).toHaveStyle({
        backgroundColor: 'rgb(231, 76, 60)',
      });
    });

    expect(screen.getByText('Member').firstElementChild).toHaveStyle({
      backgroundColor: 'rgb(32, 102, 148)',
    });
    expect(screen.getByText('Manager').firstElementChild).toHaveStyle({
      backgroundColor: 'rgba(0, 0, 0, 0)',
    });
  });

  it('says so plainly when somebody holds none', async () => {
    accountMocks.fetchAccounts.mockResolvedValue([account({ roles: [] })]);

    renderInAnAddress(<AccountsPanel />);

    expect(await screen.findByText('No roles')).toBeInTheDocument();
  });

  it('marks an administrator by what they resolve to, not by a column', async () => {
    accountMocks.fetchAccounts.mockResolvedValue([
      account({ isAdministrator: true, roles: ['Administrator'] }),
    ]);

    renderInAnAddress(<AccountsPanel />);

    expect(await screen.findByText('Administrator')).toBeInTheDocument();
  });

  it('shows when each account last signed in', async () => {
    accountMocks.fetchAccounts.mockResolvedValue([account({ lastSignedInAt: null })]);

    renderInAnAddress(<AccountsPanel />);

    expect(await screen.findByText('Never')).toBeInTheDocument();
  });

  describe('banning', () => {
    it('bans somebody', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await confirm(user, 'Dan', /^Ban$/, 'Ban');

      expect(accountMocks.banAccount).toHaveBeenCalledWith('usr_1', expect.any(String));
    });

    it('shows a ban and why, in place of the address', async () => {
      accountMocks.fetchAccounts.mockResolvedValue([
        account({ isBanned: true, banReason: 'kept pausing the film' }),
      ]);

      renderInAnAddress(<AccountsPanel />);

      expect(await screen.findByText('banned')).toBeInTheDocument();
      expect(screen.getByText(/kept pausing the film/)).toBeInTheDocument();
    });

    it('offers to let a banned account back in rather than banning it again', async () => {
      accountMocks.fetchAccounts.mockResolvedValue([account({ isBanned: true })]);

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await choose(user, 'Dan', /Unban/);

      expect(accountMocks.unbanAccount).toHaveBeenCalledWith('usr_1');
      expect(accountMocks.banAccount).not.toHaveBeenCalled();
    });

    it('explains a refusal rather than reporting a failure', async () => {
      accountMocks.banAccount.mockResolvedValue({
        message: 'That would leave no administrators on this server.',
      });

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await confirm(user, 'Dan', /^Ban$/, 'Ban');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'That would leave no administrators',
      );
    });

    it('offers neither a ban nor deletion to somebody who may not manage accounts', async () => {
      granted.withheld.add('account.manage');

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await user.click(await screen.findByRole('button', { name: 'Actions for Dan' }));

      expect(await screen.findByRole('menuitem', { name: /Edit account/ })).toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /^Ban/ })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /Delete account/ })).not.toBeInTheDocument();
    });

    it('offers neither a ban nor deletion on an account out of reach, and both on the rest', async () => {
      reach.outOfReach = ['usr_1'];

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await user.click(await screen.findByRole('button', { name: 'Actions for Dan' }));

      expect(await screen.findByRole('menuitem', { name: /Edit account/ })).toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /^Ban/ })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /Delete account/ })).not.toBeInTheDocument();

      await user.keyboard('{Escape}');
      await user.click(await screen.findByRole('button', { name: 'Actions for Sam' }));

      expect(await screen.findByRole('menuitem', { name: /^Ban/ })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: /Delete account/ })).toBeInTheDocument();
    });

    it('does not offer to unban a banned account out of reach', async () => {
      reach.outOfReach = ['usr_1'];
      accountMocks.fetchAccounts.mockResolvedValue([account({ isBanned: true })]);

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await user.click(await screen.findByRole('button', { name: 'Actions for Dan' }));

      expect(await screen.findByRole('menuitem', { name: /Edit account/ })).toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /^(Ban|Unban)/ })).not.toBeInTheDocument();
    });

    it('tells the editor whether the account it opened is out of reach', async () => {
      reach.outOfReach = ['usr_1'];

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      expect(within(await edit(user, 'Dan')).getByText('Out of reach')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Close the editor' }));

      expect(within(await edit(user, 'Sam')).getByText('Within reach')).toBeInTheDocument();
    });
  });

  describe('adding somebody', () => {
    it('will not add without a name', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await openInvite(user);
      await user.click(screen.getByRole('button', { name: 'Add' }));

      expect(accountMocks.inviteAccount).not.toHaveBeenCalled();
    });

    it('adds somebody with only a name and hands over their setup link', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await openInvite(user);
      await user.type(screen.getByLabelText('Name'), 'Alex');
      await user.click(screen.getByRole('button', { name: 'Add' }));

      expect(accountMocks.inviteAccount).toHaveBeenCalledWith({ name: 'Alex', lifetimeDays: 7 });
      expect(await screen.findByDisplayValue(LINK.url)).toBeInTheDocument();
      expect(notify.worked).toHaveBeenCalledWith('Added Alex.');
    });

    it('asks once however many times Add is pressed while it is asking', async () => {
      let answer: (outcome: object) => void = () => undefined;

      accountMocks.inviteAccount.mockReturnValue(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await openInvite(user);
      await user.type(screen.getByLabelText('Name'), 'Alex');

      const add = screen.getByRole('button', { name: 'Add' });

      await user.click(add);

      expect(add).toHaveAttribute('aria-busy', 'true');

      await user.click(add);

      expect(accountMocks.inviteAccount).toHaveBeenCalledTimes(1);

      answer({ kind: 'refused', refusal: { message: 'That email address is already in use.' } });

      expect(await screen.findByText('That email address is already in use.')).toBeInTheDocument();
    });

    it('keeps the link it just made to copy again from the list', async () => {
      const user = userEvent.setup({ delay: null });

      accountMocks.fetchAccounts.mockResolvedValue([
        ...ACCOUNTS,
        account({
          id: 'usr_3',
          name: 'Alex',
          username: 'alex',
          email: null,
          canSignIn: false,
          setup: { state: 'waiting', expiresAt: LINK.expiresAt },
        }),
      ]);

      renderInAnAddress(<AccountsPanel />);

      await openInvite(user);
      await user.type(screen.getByLabelText('Name'), 'Alex');
      await user.click(screen.getByRole('button', { name: 'Add' }));
      await user.click(await screen.findByRole('button', { name: 'Done' }));

      expect(await screen.findByRole('button', { name: /Copy link/ })).toBeInTheDocument();
    });
  });

  describe('setup links', () => {
    const WAITING = account({
      id: 'usr_3',
      name: 'Alex',
      username: 'alex',
      email: null,
      canSignIn: false,
      setup: { state: 'waiting', expiresAt: LINK.expiresAt },
    });

    it('says who is waiting for setup, and never shows a placeholder address', async () => {
      accountMocks.fetchAccounts.mockResolvedValue([...ACCOUNTS, WAITING]);

      renderInAnAddress(<AccountsPanel />);

      expect(await screen.findByText('Waiting for setup')).toBeInTheDocument();
      expect(screen.getByText('@alex')).toBeInTheDocument();
      expect(screen.queryByText(/no-email/)).not.toBeInTheDocument();
    });

    it('shows only those waiting when asked', async () => {
      accountMocks.fetchAccounts.mockResolvedValue([...ACCOUNTS, WAITING]);

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await user.click(await screen.findByRole('button', { name: 'Filter accounts' }));
      await user.click(await screen.findByRole('menuitemradio', { name: 'Waiting for setup (1)' }));

      expect(screen.getByText('Alex')).toBeInTheDocument();
      expect(screen.queryByText('Sam')).not.toBeInTheDocument();
    });

    it('makes a new link where the old one is not held, and opens it in the editor on its signing-in page', async () => {
      accountMocks.fetchAccounts.mockResolvedValue([
        account({ ...WAITING, setup: { state: 'expired', expiresAt: '2026-01-01T00:00:00.000Z' } }),
      ]);

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      expect(await screen.findByText('Link expired')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /New link/ }));

      expect(linkMocks.issueSetupLink).toHaveBeenCalledWith('usr_3', 7);

      const editor = await screen.findByRole('region', { name: 'Editing Alex' });

      expect(within(editor).getByText('On the signIn page')).toBeInTheDocument();
      expect(within(editor).getByText(LINK.url)).toBeInTheDocument();
    });

    it('offers an account in use a link to choose a new password', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await choose(user, 'Dan', /Send a setup link/);

      expect(linkMocks.issueSetupLink).toHaveBeenCalledWith('usr_1', 7);
    });

    it('emails a link only where the server sends them and the account has an address', async () => {
      linkMocks.canEmailSetupLinks = true;
      accountMocks.fetchAccounts.mockResolvedValue([...ACCOUNTS, WAITING]);

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await choose(user, 'Dan', /Send by email/);

      expect(linkMocks.emailSetupLink).toHaveBeenCalledWith('usr_1', { lifetimeDays: 7 });

      await user.click(await screen.findByRole('button', { name: 'Actions for Alex' }));

      expect(screen.queryByRole('menuitem', { name: /Send by email/ })).not.toBeInTheDocument();
    });
  });

  describe('removing', () => {
    it('removes somebody', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await confirm(user, 'Dan', /Delete account/, 'Delete account');

      expect(accountMocks.removeAccount).toHaveBeenCalledWith('usr_1');
    });

    it('explains a refusal', async () => {
      accountMocks.removeAccount.mockResolvedValue({
        message: 'You can’t do that to your own account.',
      });

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await confirm(user, 'Dan', /Delete account/, 'Delete account');

      expect(await screen.findByRole('alert')).toHaveTextContent('your own account');
    });
  });

  describe('the editor', () => {
    it('opens nobody until somebody is chosen', async () => {
      renderInAnAddress(<AccountsPanel />);

      await screen.findByText('@dan · dan@valence.local');

      expect(screen.queryByRole('region', { name: /^Editing/ })).not.toBeInTheDocument();
    });

    it('opens the account chosen from its menu, on its profile page', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      await choose(user, 'Dan', /Edit account/);

      const editor = await screen.findByRole('region', { name: 'Editing Dan' });

      expect(within(editor).getByText('On the profile page')).toBeInTheDocument();
      expect(within(editor).getByText('No link held')).toBeInTheDocument();
    });

    it('opens an account from its name in the list', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      expect(await edit(user, 'Sam')).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Editing Dan' })).not.toBeInTheDocument();
    });

    it('moves to the page the editor asks for', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      await user.click(within(editor).getByRole('button', { name: 'Show roles' }));

      expect(within(editor).getByText('On the roles page')).toBeInTheDocument();
    });

    it('opens on the profile page again after being closed on another', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      await user.click(within(editor).getByRole('button', { name: 'Show roles' }));
      await user.click(within(editor).getByRole('button', { name: 'Close the editor' }));

      expect(await edit(user, 'Dan')).toHaveTextContent('On the profile page');
    });

    it('closes when the editor is dismissed', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      await user.click(within(editor).getByRole('button', { name: 'Close the editor' }));

      expect(screen.queryByRole('region', { name: 'Editing Dan' })).not.toBeInTheDocument();
    });

    it('hands the editor every role on the server', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      expect(await within(editor).findByText('2 roles to give')).toBeInTheDocument();
    });

    it('asks for no roles, and hands the editor none, where roles may not be given', async () => {
      granted.withheld.add('account.roles');

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      expect(within(editor).getByText('0 roles to give')).toBeInTheDocument();
      expect(mocks.fetchRoles).not.toHaveBeenCalled();
    });

    it('reads the accounts again when the editor says something changed', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');
      const reads = accountMocks.fetchAccounts.mock.calls.length;

      await user.click(within(editor).getByRole('button', { name: 'Say something changed' }));

      await waitFor(() => {
        expect(accountMocks.fetchAccounts.mock.calls.length).toBeGreaterThan(reads);
      });
    });

    it('asks before banning from the editor, and bans once that is confirmed', async () => {
      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      await user.click(within(editor).getByRole('button', { name: 'Ban from the editor' }));

      const asking = await screen.findByRole('dialog', { name: 'Ban this account?' });

      expect(accountMocks.banAccount).not.toHaveBeenCalled();

      await user.click(within(asking).getByRole('button', { name: 'Ban' }));

      await waitFor(() => {
        expect(accountMocks.banAccount).toHaveBeenCalledWith('usr_1', expect.any(String));
      });
      await waitFor(() => {
        expect(notify.worked).toHaveBeenCalledWith('Banned Dan.');
      });
    });

    it('lets a banned account back in from the editor without asking', async () => {
      accountMocks.fetchAccounts.mockResolvedValue([account({ isBanned: true })]);

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      await user.click(within(editor).getByRole('button', { name: 'Unban from the editor' }));

      expect(accountMocks.unbanAccount).toHaveBeenCalledWith('usr_1');
      expect(accountMocks.banAccount).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog', { name: 'Ban this account?' })).not.toBeInTheDocument();
      await waitFor(() => {
        expect(notify.worked).toHaveBeenCalledWith('Account unbanned.');
      });
    });

    it('tells of a refusal from inside the editor in a toast rather than behind it', async () => {
      accountMocks.fetchAccounts.mockResolvedValue([account({ isBanned: true })]);
      accountMocks.unbanAccount.mockResolvedValue({
        message: 'You can’t do that to your own account.',
      });

      const user = userEvent.setup({ delay: null });
      renderInAnAddress(<AccountsPanel />);

      const editor = await edit(user, 'Dan');

      await user.click(within(editor).getByRole('button', { name: 'Unban from the editor' }));

      await waitFor(() => {
        expect(notify.failed).toHaveBeenCalledWith('You can’t do that to your own account.');
      });
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountsPanel.displayName).toBe('AccountsPanel');
  });
});
