import { render, userEvent, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchApiKeys } from '@ValenceClient/account/fetchApiKeys';
import { RequestFailed } from '@ValenceClient/query/RequestFailed';
import { fetchSession, listPasskeys } from '@ValenceClient/session/auth';
import { aSessionUser } from '@ValenceMobile/testing/aSessionUser';
import { TheSecurity } from './TheSecurity';

jest.mock('@ValenceClient/session/auth', () => ({
  ...jest.requireActual<object>('@ValenceClient/session/auth'),
  fetchSession: jest.fn(),
  listPasskeys: jest.fn(),
}));

jest.mock('@ValenceClient/account/fetchApiKeys', () => ({ fetchApiKeys: jest.fn() }));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchSession).mockResolvedValue(aSessionUser());
  jest.mocked(listPasskeys).mockResolvedValue([]);
  jest.mocked(fetchApiKeys).mockReset().mockResolvedValue([]);
});

describe('TheSecurity', () => {
  it('offers two-factor authentication, saying it is off, and opens it once pressed', async () => {
    const onOpen = jest.fn();
    const drawn = await render(<TheSecurity onOpen={onOpen} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Two-factor authentication')).toBeTruthy();
    expect(await drawn.findByText('Off')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Two-factor authentication' }));

    expect(onOpen).toHaveBeenCalledWith('twoFactor');
  });

  it('says two-factor authentication is on where it is', async () => {
    jest.mocked(fetchSession).mockResolvedValue(aSessionUser({ twoFactorEnabled: true }));

    const drawn = await render(<TheSecurity onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('On')).toBeTruthy();
  });

  it('opens the passkeys once pressed', async () => {
    const onOpen = jest.fn();
    const drawn = await render(<TheSecurity onOpen={onOpen} />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole('button', { name: 'Passkeys' }));

    expect(onOpen).toHaveBeenCalledWith('passkeys');
  });

  it('opens the API keys once pressed', async () => {
    const onOpen = jest.fn();
    const drawn = await render(<TheSecurity onOpen={onOpen} />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole('button', { name: 'API keys' }));

    expect(onOpen).toHaveBeenCalledWith('apiKeys');
  });

  it('offers no API keys to an account the server keeps them from', async () => {
    jest.mocked(fetchApiKeys).mockRejectedValue(new RequestFailed('/api/account/api-keys', 403));

    const drawn = await render(<TheSecurity onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Two-factor authentication')).toBeTruthy();
    await waitFor(() => {
      expect(drawn.queryByText('API keys')).toBeNull();
    });
    expect(fetchApiKeys).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheSecurity.displayName).toBe('TheSecurity');
  });
});
