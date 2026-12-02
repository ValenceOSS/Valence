import { render, userEvent, waitFor } from '@testing-library/react-native';
import { forgetPlatform, installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { signInThroughTheBrowser } from '@ValenceMobile/platform/signInThroughTheBrowser';
import { UseAPasskey } from './UseAPasskey';

jest.mock('@ValenceMobile/platform/signInThroughTheBrowser', () => ({
  signInThroughTheBrowser: jest.fn(),
}));

beforeEach(() => {
  jest.mocked(signInThroughTheBrowser).mockReset().mockResolvedValue('in');
});

describe('UseAPasskey', () => {
  it('says what it was told to', async () => {
    const drawn = await render(<UseAPasskey label="Sign in with a passkey" onIn={jest.fn()} />);

    expect(drawn.getByRole('button', { name: 'Sign in with a passkey' })).toBeTruthy();
  });

  it('lets somebody in once the browser has signed them in', async () => {
    const onIn = jest.fn();
    const drawn = await render(<UseAPasskey label="Sign in with a passkey" onIn={onIn} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Sign in with a passkey' }));

    await waitFor(() => {
      expect(onIn).toHaveBeenCalled();
    });
  });

  it('tells the browser who was already chosen, and nobody where nobody was', async () => {
    const drawn = await render(
      <UseAPasskey label="Use a passkey instead" onIn={jest.fn()} profileId="profile-1" />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Use a passkey instead' }));

    expect(signInThroughTheBrowser).toHaveBeenCalledWith('profile-1');

    const anyone = await render(<UseAPasskey label="Sign in with a passkey" onIn={jest.fn()} />);

    await userEvent.press(anyone.getByRole('button', { name: 'Sign in with a passkey' }));

    expect(signInThroughTheBrowser).toHaveBeenLastCalledWith(null);
  });

  it('says so where it did not work', async () => {
    jest.mocked(signInThroughTheBrowser).mockResolvedValue('failed');

    const onIn = jest.fn();
    const drawn = await render(<UseAPasskey label="Sign in with a passkey" onIn={onIn} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Sign in with a passkey' }));

    expect(await drawn.findByText('Couldn’t sign you in. Try again.')).toBeTruthy();
    expect(onIn).not.toHaveBeenCalled();
  });

  it('says nothing where somebody closed the sheet', async () => {
    jest.mocked(signInThroughTheBrowser).mockResolvedValue('cancelled');

    const drawn = await render(<UseAPasskey label="Sign in with a passkey" onIn={jest.fn()} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Sign in with a passkey' }));

    await waitFor(() => {
      expect(signInThroughTheBrowser).toHaveBeenCalled();
    });

    expect(drawn.queryByText('Couldn’t sign you in. Try again.')).toBeNull();
  });

  describe('at an address passkeys cannot work at', () => {
    afterEach(() => {
      forgetPlatform();
    });

    it('is greyed out and says why where the server is reached by an IP address', async () => {
      installPlatform(aFakePlatform({ serverAddress: () => 'http://192.168.1.40:8420' }));

      const drawn = await render(<UseAPasskey label="Sign in with a passkey" onIn={jest.fn()} />);

      expect(drawn.getByRole('button', { name: 'Sign in with a passkey' })).toBeDisabled();
      expect(drawn.getByText(/reached by an IP address/)).toBeTruthy();

      await userEvent.press(drawn.getByRole('button', { name: 'Sign in with a passkey' }));

      expect(signInThroughTheBrowser).not.toHaveBeenCalled();
    });

    it('is offered as usual where the server is reached by its name over HTTPS', async () => {
      installPlatform(aFakePlatform({ serverAddress: () => 'https://valence.example.com' }));

      const drawn = await render(<UseAPasskey label="Sign in with a passkey" onIn={jest.fn()} />);

      expect(drawn.getByRole('button', { name: 'Sign in with a passkey' })).toBeEnabled();
      expect(drawn.queryByText(/IP address|HTTPS/)).toBeNull();
    });
  });
});
