import { ReadDeviceSchema } from '@ValenceContracts/schemas/SignedInDevice';
import { DeviceIdentitySchema } from '@ValenceContracts/schemas/DeviceIdentity';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DeviceList } from './DeviceList';
import type { Device } from '@ValenceClient/account/fetchDevices';
import type { Refusal } from '@ValenceClient/admin/readRefusal';

const isDemo = vi.hoisted(() => vi.fn<() => boolean>());

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({ may: () => true, mayAdminister: false, isDemo: isDemo() }),
}));

const fetchDevices = vi.fn<() => Promise<Device[]>>();
const endDevice = vi.fn<(deviceId: string) => Promise<boolean>>();
const endOtherDevices = vi.fn<() => Promise<boolean>>();
const renameDevice = vi.fn<(deviceId: string, name: string | null) => Promise<boolean>>();

vi.mock('@ValenceClient/account/fetchDevices', () => ({
  fetchDevices: () => fetchDevices(),
  endDevice: (deviceId: string) => endDevice(deviceId),
  endOtherDevices: () => endOtherDevices(),
  renameDevice: (deviceId: string, name: string | null) => renameDevice(deviceId, name),
}));

const fetchAccountSessions = vi.fn<(accountId: string) => Promise<Device[]>>();
const endAccountSession = vi.fn<(accountId: string, deviceId: string) => Promise<Refusal>>();
const endAccountSessions = vi.fn<(accountId: string) => Promise<Refusal>>();

vi.mock('@ValenceClient/admin/fetchAccountSessions', () => ({
  fetchAccountSessions: (accountId: string) => fetchAccountSessions(accountId),
  endAccountSession: (accountId: string, deviceId: string) =>
    endAccountSession(accountId, deviceId),
  endAccountSessions: (accountId: string) => endAccountSessions(accountId),
}));

const failed = vi.hoisted(() => vi.fn<(message: string) => void>());
const worked = vi.hoisted(() => vi.fn<(message: string) => void>());

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed }));
vi.mock('@ValenceLabs/core/components/Toast/worked', () => ({ worked }));

const device = (overrides: Partial<Device> = {}): Device =>
  ReadDeviceSchema.parse({
    id: 'session-1',
    name: verbatimMessage('Chrome on macOS'),
    address: '10.0.0.2',
    signedInAt: '2026-08-10T09:00:00.000Z',
    expiresAt: '2026-09-10T00:00:00.000Z',
    isCurrent: false,
    ...overrides,
  });

beforeEach(() => {
  isDemo.mockReset().mockReturnValue(false);
  fetchDevices.mockReset().mockResolvedValue([]);
  endDevice.mockReset().mockResolvedValue(true);
  endOtherDevices.mockReset().mockResolvedValue(true);
  renameDevice.mockReset().mockResolvedValue(true);
  fetchAccountSessions.mockReset().mockResolvedValue([]);
  endAccountSession.mockReset().mockResolvedValue(null);
  endAccountSessions.mockReset().mockResolvedValue(null);
  failed.mockReset();
  worked.mockReset();
});

/**
 * Renames a device the way a person does: the button on its row, then the dialog.
 */
const rename = async (user: ReturnType<typeof userEvent.setup>, name: string, to: string) => {
  await user.click(await screen.findByRole('button', { name: `Rename ${name}` }));
  await user.clear(await screen.findByLabelText('Name'));

  if (to !== '') {
    await user.type(screen.getByLabelText('Name'), to);
  }

  await user.click(screen.getByRole('button', { name: 'Save' }));
};

/**
 * Signs a device out the way a person does: the button on its row, then the confirmation.
 */
const signOut = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(await screen.findByRole('button', { name: `Sign out ${name}` }));
  await user.click(await screen.findByRole('button', { name: 'Sign out device' }));
};

describe('DeviceList', () => {
  it('lists everywhere this account is signed in', async () => {
    fetchDevices.mockResolvedValue([
      device(),
      device({ id: 'session-2', name: verbatimMessage('Safari on iPhone') }),
    ]);

    render(<DeviceList />);

    expect(await screen.findByText('Chrome on macOS')).toBeInTheDocument();
    expect(screen.getByText('Safari on iPhone')).toBeInTheDocument();
  });

  it('marks the one being used, since somebody wants to know which they are holding', async () => {
    fetchDevices.mockResolvedValue([device({ isCurrent: true })]);

    render(<DeviceList />);

    expect(await screen.findByText('This device')).toBeInTheDocument();
  });

  it('offers no way to sign out of the page you are signing things out from', async () => {
    fetchDevices.mockResolvedValue([device({ isCurrent: true })]);

    render(<DeviceList />);
    await screen.findByText('This device');

    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
  });

  it('signs one out on request, and asks again afterwards', async () => {
    const user = userEvent.setup({ delay: null });

    fetchDevices.mockResolvedValue([device()]);

    render(<DeviceList />);
    await signOut(user, 'Chrome on macOS');

    expect(endDevice).toHaveBeenCalledWith('session-1');
    await waitFor(() => {
      expect(fetchDevices).toHaveBeenCalledTimes(2);
    });
  });

  it('offers to rename the device being used, but not to sign it out', async () => {
    const user = userEvent.setup({ delay: null });

    fetchDevices.mockResolvedValue([device({ isCurrent: true })]);

    render(<DeviceList />);

    await user.click(await screen.findByRole('button', { name: 'Rename Chrome on macOS' }));

    expect(await screen.findByLabelText('Name')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Sign out Chrome on macOS' }),
    ).not.toBeInTheDocument();
  });

  it('names a device apart from what it reaches Valence through', async () => {
    fetchDevices.mockResolvedValue([
      device({
        device: verbatimMessage('Dan’s MacBook Pro'),
        client: verbatimMessage('Chrome on macOS'),
      }),
    ]);

    render(<DeviceList />);

    expect(await screen.findByText('Dan’s MacBook Pro')).toBeInTheDocument();
    expect(screen.getByText('Chrome on macOS · 10.0.0.2')).toBeInTheDocument();
  });

  it('renames a device on request, and asks again afterwards', async () => {
    const user = userEvent.setup({ delay: null });

    fetchDevices.mockResolvedValue([device()]);

    render(<DeviceList />);
    await rename(user, 'Chrome on macOS', 'Work laptop');

    await waitFor(() => {
      expect(fetchDevices).toHaveBeenCalledTimes(2);
    });
    expect(renameDevice).toHaveBeenCalledWith('session-1', 'Work laptop');
    expect(failed).not.toHaveBeenCalled();
  });

  it('starts the rename with what the device was renamed to, and says what emptying it goes back to', async () => {
    const user = userEvent.setup({ delay: null });

    fetchDevices.mockResolvedValue([
      device({
        device: verbatimMessage('Work laptop'),
        renamed: 'Work laptop',
        identity: DeviceIdentitySchema.parse({
          app: 'browser',
          system: 'macos',
          form: 'computer',
          browser: 'chrome',
        }),
      }),
    ]);

    render(<DeviceList />);
    await user.click(await screen.findByRole('button', { name: 'Rename Work laptop' }));

    expect(await screen.findByLabelText('Name')).toHaveValue('Work laptop');
    expect(screen.getByText('Leave it empty to go back to Mac.')).toBeInTheDocument();
  });

  it('gives a device back its own name when the name is emptied', async () => {
    const user = userEvent.setup({ delay: null });

    fetchDevices.mockResolvedValue([device({ renamed: 'Work laptop' })]);

    render(<DeviceList />);
    await rename(user, 'Chrome on macOS', '');

    await waitFor(() => {
      expect(renameDevice).toHaveBeenCalledWith('session-1', null);
    });
  });

  it('says so when a device could not be renamed', async () => {
    const user = userEvent.setup({ delay: null });

    renameDevice.mockResolvedValue(false);
    fetchDevices.mockResolvedValue([device()]);

    render(<DeviceList />);
    await rename(user, 'Chrome on macOS', 'Work laptop');

    await waitFor(() => {
      expect(failed).toHaveBeenCalledWith('That device couldn’t be renamed.');
    });
  });

  it('offers to sign out everywhere else only where there is an else', async () => {
    fetchDevices.mockResolvedValue([device({ isCurrent: true })]);

    render(<DeviceList />);
    await screen.findByText('This device');

    expect(
      screen.queryByRole('button', { name: /Sign out everywhere else/ }),
    ).not.toBeInTheDocument();
  });

  it('lists the devices of a shared demo account but signs none of them out', async () => {
    isDemo.mockReturnValue(true);
    fetchDevices.mockResolvedValue([device({ isCurrent: true }), device({ id: 'session-2' })]);

    render(<DeviceList />);

    expect(await screen.findByText('This device')).toBeInTheDocument();
    expect(screen.getAllByText('Chrome on macOS')).toHaveLength(2);
    expect(
      screen.queryByRole('button', { name: /Sign out everywhere else/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Actions for Chrome on macOS' }),
    ).not.toBeInTheDocument();
  });

  it('signs out everywhere else on request', async () => {
    const user = userEvent.setup({ delay: null });

    fetchDevices.mockResolvedValue([device({ isCurrent: true }), device({ id: 'session-2' })]);

    render(<DeviceList />);
    await user.click(await screen.findByRole('button', { name: /Sign out everywhere else/ }));
    await user.click(await screen.findByRole('button', { name: 'Sign out all' }));

    expect(endOtherDevices).toHaveBeenCalled();
  });

  it('puts that way out in the strip of the card holding the devices', async () => {
    fetchDevices.mockResolvedValue([device({ isCurrent: true }), device({ id: 'session-2' })]);

    render(<DeviceList />);

    const strip = (await screen.findByRole('heading', { name: 'Other devices' })).closest('header');

    expect(strip).not.toBeNull();
    expect(
      await within(strip ?? document.body).findByRole('button', {
        name: /Sign out everywhere else/,
      }),
    ).toBeInTheDocument();
  });

  it('holds this device in a card of its own, apart from the others', async () => {
    fetchDevices.mockResolvedValue([device({ isCurrent: true }), device({ id: 'session-2' })]);

    render(<DeviceList />);

    expect(await screen.findByRole('heading', { name: 'This device' })).toBeInTheDocument();
    expect(screen.getAllByText('Chrome on macOS')).toHaveLength(2);
  });

  it('says so where this is the only device signed in', async () => {
    fetchDevices.mockResolvedValue([device({ isCurrent: true })]);

    render(<DeviceList />);

    expect(
      await screen.findByText('You’re not signed in on any other device.'),
    ).toBeInTheDocument();
  });

  it('shows every other device at once, for the page to scroll through', async () => {
    fetchDevices.mockResolvedValue(
      Array.from({ length: 12 }, (_, at) =>
        device({ id: `session-${at.toString()}`, name: verbatimMessage(`Phone ${at.toString()}`) }),
      ),
    );

    render(<DeviceList />);

    expect(await screen.findByText('Phone 0')).toBeInTheDocument();
    expect(screen.getByText('Phone 11')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('says so plainly when it has nothing to show', async () => {
    render(<DeviceList />);

    expect(await screen.findByText(/No signed-in devices were found/)).toBeInTheDocument();
  });

  it('says so where the devices could not be read, and reads them again when asked', async () => {
    const user = userEvent.setup({ delay: null });

    fetchDevices.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([device()]);

    render(<DeviceList />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t load your signed-in devices.',
    );

    await user.click(screen.getByRole('button', { name: /try again/iu }));

    expect(await screen.findByText('Chrome on macOS')).toBeInTheDocument();
  });

  describe('somebody else’s account', () => {
    it('lists every device it is signed in on in one card, renaming none', async () => {
      fetchAccountSessions.mockResolvedValue([device(), device({ id: 'session-2' })]);

      render(<DeviceList accountId="usr_2" />);

      expect(await screen.findAllByText('Chrome on macOS')).toHaveLength(2);
      expect(fetchAccountSessions).toHaveBeenCalledWith('usr_2');
      expect(screen.getByText('Signed in')).toBeInTheDocument();
      expect(screen.queryByText('This device')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Rename/u })).not.toBeInTheDocument();
    });

    it('signs one out, and says so', async () => {
      const user = userEvent.setup({ delay: null });

      fetchAccountSessions.mockResolvedValue([device()]);

      render(<DeviceList accountId="usr_2" />);
      await signOut(user, 'Chrome on macOS');

      expect(endAccountSession).toHaveBeenCalledWith('usr_2', 'session-1');
      await waitFor(() => {
        expect(worked).toHaveBeenCalledOnce();
      });
    });

    it('says why the server would not sign a device out', async () => {
      const user = userEvent.setup({ delay: null });

      fetchAccountSessions.mockResolvedValue([device()]);
      endAccountSession.mockResolvedValue({ message: 'That account ranks above yours.' });

      render(<DeviceList accountId="usr_2" />);
      await signOut(user, 'Chrome on macOS');

      await waitFor(() => {
        expect(failed).toHaveBeenCalledWith('That account ranks above yours.');
      });
    });

    it('signs it out everywhere, and says why where the server would not', async () => {
      const user = userEvent.setup({ delay: null });

      fetchAccountSessions.mockResolvedValue([device()]);
      endAccountSessions.mockResolvedValue({ message: 'That account ranks above yours.' });

      render(<DeviceList accountId="usr_2" />);
      await user.click(await screen.findByRole('button', { name: /Sign out everywhere/u }));
      await user.click(await screen.findByRole('button', { name: 'Sign out all' }));

      expect(endAccountSessions).toHaveBeenCalledWith('usr_2');
      await waitFor(() => {
        expect(failed).toHaveBeenCalledWith('That account ranks above yours.');
      });
    });

    it('says so where its devices could not be read', async () => {
      fetchAccountSessions.mockRejectedValue(new Error('forbidden'));

      render(<DeviceList accountId="usr_2" />);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Couldn’t load this account’s signed-in devices.',
      );
    });

    it('says so where it is signed in nowhere', async () => {
      render(<DeviceList accountId="usr_2" />);

      expect(
        await screen.findByText('This account isn’t signed in on any device.'),
      ).toBeInTheDocument();
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DeviceList.displayName).toBe('DeviceList');
  });
});
