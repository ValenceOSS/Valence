import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { ReadDeviceSchema } from '@ValenceContracts/schemas/SignedInDevice';
import { act, render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { Alert } from 'react-native';
import { endOtherDevices, fetchDevices } from '@ValenceClient/account/fetchDevices';
import { fetchMyPermissions } from '@ValenceClient/session/fetchMyPermissions';
import { TheDevices } from './TheDevices';

jest.mock('@ValenceClient/account/fetchDevices');
jest.mock('@ValenceClient/session/fetchMyPermissions');

const aDevice = (id: string, name: string, isCurrent: boolean, more: object = {}) =>
  ReadDeviceSchema.parse({
    id,
    name: verbatimMessage(name),
    address: null,
    signedInAt: '2026-09-20T10:00:00.000Z',
    expiresAt: '2026-10-20T10:00:00.000Z',
    isCurrent,
    ...more,
  });

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchMyPermissions).mockResolvedValue({ permissions: [], isAdministrator: false });
});

describe('TheDevices', () => {
  it('lists where this account is signed in, this phone first, and opens one once pressed', async () => {
    jest
      .mocked(fetchDevices)
      .mockResolvedValue([
        aDevice('tv', 'Living room', false),
        aDevice('here', 'This iPhone', true),
      ]);
    const onOpen = jest.fn();
    const drawn = await render(<TheDevices onOpen={onOpen} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Living room')).toBeTruthy();
    expect(drawn.getByText('This phone')).toBeTruthy();

    const [first] = drawn.getAllByText(/^(This iPhone|Living room)$/u);

    expect(first).toHaveTextContent('This iPhone');

    await userEvent.press(drawn.getByRole('button', { name: 'Living room' }));

    expect(onOpen).toHaveBeenCalledWith('tv');
  });

  it('offers to sign a television in', async () => {
    jest.mocked(fetchDevices).mockResolvedValue([aDevice('here', 'This iPhone', true)]);
    const onOpen = jest.fn();
    const drawn = await render(<TheDevices onOpen={onOpen} />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole('button', { name: 'Sign in to a TV' }));

    expect(onOpen).toHaveBeenCalledWith('television');
  });

  it('signs every other device out once asked', async () => {
    jest
      .mocked(fetchDevices)
      .mockResolvedValue([
        aDevice('here', 'This iPhone', true),
        aDevice('tv', 'Living room', false),
      ]);
    jest.mocked(endOtherDevices).mockResolvedValue(true);
    const asking = jest.spyOn(Alert, 'alert');
    const drawn = await render(<TheDevices onOpen={jest.fn()} />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole('button', { name: 'Sign out everywhere else' }));
    await act(() => {
      asking.mock.calls
        .at(-1)?.[2]
        ?.find((button) => button.style === 'destructive')
        ?.onPress?.();
    });

    expect(endOtherDevices).toHaveBeenCalled();
    asking.mockRestore();
  });

  it('offers no signing out everywhere else where this phone is the only device', async () => {
    jest.mocked(fetchDevices).mockResolvedValue([aDevice('here', 'This iPhone', true)]);
    const drawn = await render(<TheDevices onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('This iPhone')).toBeTruthy();
    expect(drawn.queryByText('Sign out everywhere else')).toBeNull();
  });

  it('lists where a shared demo account is signed in, but signs none of it out', async () => {
    jest
      .mocked(fetchMyPermissions)
      .mockResolvedValue({ permissions: [], isAdministrator: false, isDemo: true });
    jest
      .mocked(fetchDevices)
      .mockResolvedValue([
        aDevice('here', 'This iPhone', true),
        aDevice('tv', 'Living room', false),
      ]);
    const drawn = await render(<TheDevices onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Living room')).toBeTruthy();
    await act(() => Promise.resolve());

    expect(drawn.queryByText('Sign out everywhere else')).toBeNull();
  });

  it('says so where the devices could not be read', async () => {
    jest.mocked(fetchDevices).mockRejectedValue(new Error('offline'));
    const drawn = await render(<TheDevices onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Couldn’t load these.')).toBeTruthy();
  });

  it('names each device apart from what it reaches Valence through', async () => {
    jest.mocked(fetchDevices).mockResolvedValue([
      aDevice('here', 'This iPhone', true),
      aDevice('mac', 'Chrome on macOS', false, {
        device: verbatimMessage('Dan’s MacBook Pro'),
        client: verbatimMessage('Chrome on macOS'),
        isActiveNow: true,
      }),
    ]);
    const drawn = await render(<TheDevices onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Dan’s MacBook Pro')).toBeTruthy();
    expect(drawn.getByText('Chrome on macOS · Active now')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Dan’s MacBook Pro' })).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheDevices.displayName).toBe('TheDevices');
  });
});
