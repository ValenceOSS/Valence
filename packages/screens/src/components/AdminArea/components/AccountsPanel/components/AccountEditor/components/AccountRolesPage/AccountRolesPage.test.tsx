import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { assignRole, fetchAccountPermissions, removeRole } from '@ValenceClient/admin/fetchRoles';
import { ADMINISTRATOR } from '@ValenceContracts/schemas/Permission';
import type { Refusal } from '@ValenceClient/admin/fetchRoles';
import type { Role } from '@ValenceContracts/schemas/Permission';
import { AccountRolesPage } from './AccountRolesPage';

const notify = vi.hoisted(() => ({ failed: vi.fn(), worked: vi.fn() }));

vi.mock('@ValenceUI/notify', () => ({ notify }));
vi.mock('@ValenceClient/admin/fetchRoles', () => ({
  fetchAccountPermissions: vi.fn(),
  assignRole: vi.fn(),
  removeRole: vi.fn(),
}));

const ADMINISTRATORS: Role = {
  id: 'role-1',
  name: 'Administrator',
  position: 300,
  permissions: [ADMINISTRATOR],
  color: '#e74c3c',
};

const MEMBERS: Role = {
  id: 'role-2',
  name: 'Member',
  position: 100,
  permissions: ['sharing.link', 'requests.ask'],
  color: null,
};

/**
 * Draws the page for Dan's account, with what it tells its caller standing in.
 *
 * @param roles - Every role on the server.
 * @returns What it tells its caller.
 */
const draw = (roles: readonly Role[] = [ADMINISTRATORS, MEMBERS]) => {
  const onChanged = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

  renderInAnAddress(
    <AccountRolesPage accountId="usr-1" name="Dan" roles={roles} onChanged={onChanged} />,
  );

  return { onChanged };
};

/**
 * Waits for the server to have said which roles Dan holds, since a switch moved before that answer
 * lands would be overwritten by it.
 */
const heldRead = async () => {
  await waitFor(() => {
    expect(screen.getByRole('switch', { name: 'Give Dan the Member role' })).toBeChecked();
  });
};

beforeEach(() => {
  notify.failed.mockReset();
  vi.mocked(fetchAccountPermissions)
    .mockReset()
    .mockResolvedValue({ roles: [MEMBERS], overrides: [], effective: ['sharing.link'] });
  vi.mocked(assignRole).mockReset().mockResolvedValue(null);
  vi.mocked(removeRole).mockReset().mockResolvedValue(null);
});

describe('AccountRolesPage', () => {
  it('draws a switch for every role on the server', async () => {
    draw();

    await heldRead();

    expect(screen.getAllByRole('switch')).toHaveLength(2);
  });

  it('marks the roles the account holds', async () => {
    draw();

    await heldRead();

    expect(screen.getByRole('switch', { name: 'Give Dan the Member role' })).toBeChecked();
    expect(
      screen.getByRole('switch', { name: 'Give Dan the Administrator role' }),
    ).not.toBeChecked();
  });

  it('says how much each role allows', async () => {
    draw();

    await heldRead();

    expect(screen.getByText('Everything')).toBeInTheDocument();
    expect(screen.getByText('2 permissions')).toBeInTheDocument();
  });

  it('holds every switch still until the server has said which roles the account holds', () => {
    vi.mocked(fetchAccountPermissions).mockReturnValue(new Promise(() => undefined));

    draw();

    expect(screen.getByRole('switch', { name: 'Give Dan the Member role' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Give Dan the Administrator role' })).toBeDisabled();
  });

  it('gives a role the moment it is switched on, and shows it on while the server is asked', async () => {
    let answer: (refusal: Refusal) => void = () => undefined;

    vi.mocked(assignRole).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const user = userEvent.setup();
    const { onChanged } = draw();

    await heldRead();

    const giving = screen.getByRole('switch', { name: 'Give Dan the Administrator role' });

    await user.click(giving);

    expect(assignRole).toHaveBeenCalledWith('usr-1', 'role-1');
    expect(giving).toBeChecked();
    expect(giving).toBeDisabled();
    expect(onChanged).not.toHaveBeenCalled();

    answer(null);

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it('takes a role back the moment it is switched off', async () => {
    const user = userEvent.setup();
    const { onChanged } = draw();

    await heldRead();
    await user.click(screen.getByRole('switch', { name: 'Give Dan the Member role' }));

    expect(removeRole).toHaveBeenCalledWith('usr-1', 'role-2');
    expect(assignRole).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
  });

  it('says why, and puts the switch back, where the server would not give the role', async () => {
    vi.mocked(assignRole).mockResolvedValue({
      message: 'That role is equal to or higher than yours.',
    });

    const user = userEvent.setup();
    const { onChanged } = draw();

    await heldRead();

    const giving = screen.getByRole('switch', { name: 'Give Dan the Administrator role' });

    await user.click(giving);

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That role is equal to or higher than yours.');
    });
    await waitFor(() => {
      expect(giving).toBeEnabled();
    });
    expect(giving).not.toBeChecked();
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('says so where there are no roles yet', () => {
    draw([]);

    expect(screen.getByText('There are no roles yet.')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountRolesPage.displayName).toBe('AccountRolesPage');
  });
});
