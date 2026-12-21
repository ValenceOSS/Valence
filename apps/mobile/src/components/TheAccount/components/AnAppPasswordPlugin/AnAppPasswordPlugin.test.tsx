import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchAppPasswords } from '@ValenceClient/plugins/fetchAppPasswords';
import { makeAppPassword } from '@ValenceClient/plugins/makeAppPassword';
import { removeAppPassword } from '@ValenceClient/plugins/removeAppPassword';
import { setStringAsync } from 'expo-clipboard';
import { AnAppPasswordPlugin } from './AnAppPasswordPlugin';

jest.mock('@ValenceClient/plugins/fetchAppPasswords', () => ({ fetchAppPasswords: jest.fn() }));

jest.mock('@ValenceClient/plugins/makeAppPassword', () => ({ makeAppPassword: jest.fn() }));

jest.mock('@ValenceClient/plugins/removeAppPassword', () => ({ removeAppPassword: jest.fn() }));

const ADDRESS = 'https://valence.example.com/rest';

const PHONE = {
  id: 'p1',
  login: 'dan-phone',
  label: 'Phone',
  createdAt: '2026-12-01T10:00:00.000Z',
  lastUsedAt: null,
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchAppPasswords).mockResolvedValue({
    address: ADDRESS,
    routes: [{ id: 'rest', title: 'Subsonic' }],
    passwords: [PHONE],
  });
  jest.mocked(removeAppPassword).mockReset().mockResolvedValue(undefined);
});

describe('AnAppPasswordPlugin', () => {
  it('gives the address an app is pointed at and lists each password made', async () => {
    const drawn = await render(<AnAppPasswordPlugin pluginId="subsonic" pluginName="Subsonic" />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText(ADDRESS)).toBeTruthy();
    expect(drawn.getByText('Phone')).toBeTruthy();
  });

  it('shows a password just made this once, with the name to sign in with', async () => {
    jest.mocked(makeAppPassword).mockResolvedValue({
      address: ADDRESS,
      password: { ...PHONE, id: 'p2', login: 'dan-tablet', label: 'Tablet' },
      secret: 'a-long-secret',
    });

    const drawn = await render(<AnAppPasswordPlugin pluginId="subsonic" pluginName="Subsonic" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(await drawn.findByPlaceholderText('My phone'), 'Tablet');
    await fireEvent.press(drawn.getByText('Make app password'));

    await fireEvent.press(await drawn.findByRole('button', { name: 'Password' }));

    expect(setStringAsync).toHaveBeenCalledWith('a-long-secret');
    expect(drawn.getByText('dan-tablet')).toBeTruthy();
    expect(drawn.getByText('a-long-secret')).toBeTruthy();
    expect(makeAppPassword).toHaveBeenCalledWith('subsonic', 'Tablet');
  });

  it('puts a password just made away once it is done with, never to show it again', async () => {
    jest.mocked(makeAppPassword).mockResolvedValue({
      address: ADDRESS,
      password: { ...PHONE, id: 'p2', login: 'dan-tablet', label: 'Tablet' },
      secret: 'a-long-secret',
    });

    const drawn = await render(<AnAppPasswordPlugin pluginId="subsonic" pluginName="Subsonic" />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(await drawn.findByPlaceholderText('My phone'), 'Tablet');
    await fireEvent.press(drawn.getByText('Make app password'));
    await fireEvent.press(await drawn.findByRole('button', { name: 'Done' }));

    expect(drawn.queryByText('a-long-secret')).toBeNull();
    expect(drawn.getByPlaceholderText('My phone')).toBeTruthy();
  });

  it('asks before removing one, then removes it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    const drawn = await render(<AnAppPasswordPlugin pluginId="subsonic" pluginName="Subsonic" />, {
      wrapper: CacheScope,
    });

    await fireEvent.press(await drawn.findByLabelText('Remove Phone'));

    const removing = alert.mock.calls[0]?.[2]?.find((button) => button.style === 'destructive');

    removing?.onPress?.();

    await waitFor(() => {
      expect(removeAppPassword).toHaveBeenCalledWith('subsonic', 'p1');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AnAppPasswordPlugin.displayName).toBe('AnAppPasswordPlugin');
  });
});
