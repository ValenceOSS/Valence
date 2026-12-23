import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { render, userEvent, waitFor } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { forgetPlatform, installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { signInAsProfile } from '@ValenceClient/profiles/fetchEveryone';
import { askForPasswordReset } from '@ValenceClient/session/askForPasswordReset';
import { fetchServerBuildInfo } from '@ValenceClient/about/fetchServerBuildInfo';
import { AskForThePassword } from './AskForThePassword';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

jest.mock('@ValenceClient/profiles/fetchEveryone', () => ({ signInAsProfile: jest.fn() }));
jest.mock('@ValenceClient/session/askForPasswordReset', () => ({ askForPasswordReset: jest.fn() }));
jest.mock('@ValenceClient/about/fetchServerBuildInfo', () => ({
  fetchServerBuildInfo: jest.fn(),
}));

const A_FACE: ViewerProfile = {
  id: '176acd29-9b53-4193-831d-291bc7a9d4eb',
  name: 'Dan',
  colour: '#e8503a',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => 'http://one.local:8420' }));
  jest.mocked(signInAsProfile).mockReset();
  jest.mocked(askForPasswordReset).mockReset();
  jest.mocked(fetchServerBuildInfo).mockReset().mockResolvedValue({ features: [] });
});

afterEach(() => {
  forgetPlatform();
});

describe('AskForThePassword', () => {
  it('shows whose face is being signed in as', async () => {
    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('Dan')).toBeTruthy();
  });

  it('signs in as the face that was picked', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'signedIn' });

    const onIn = jest.fn();
    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={onIn} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.type(drawn.getByLabelText('Password'), 'hunter2');
    await userEvent.press(drawn.getByText('Sign in'));

    await waitFor(() => {
      expect(signInAsProfile).toHaveBeenCalledWith(A_FACE.id, 'hunter2');
    });
    expect(onIn).toHaveBeenCalled();
  });

  it('says why it was refused, rather than doing nothing', async () => {
    jest
      .mocked(signInAsProfile)
      .mockResolvedValue({ kind: 'refused', reason: 'Incorrect password.' });

    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.type(drawn.getByLabelText('Password'), 'hunter2');
    await userEvent.press(drawn.getByText('Sign in'));

    await waitFor(() => {
      expect(drawn.getByText('Incorrect password.')).toBeTruthy();
    });
  });

  it('goes on to ask for the code where the account has a second factor', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'needsCode' });

    const onIn = jest.fn();
    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={onIn} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.type(drawn.getByLabelText('Password'), 'hunter2');
    await userEvent.press(drawn.getByText('Sign in'));

    await waitFor(() => {
      expect(drawn.getByLabelText('Authenticator code')).toBeTruthy();
    });

    expect(onIn).not.toHaveBeenCalled();
  });

  it('does not say it is through where it was refused', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'refused', reason: 'No.' });

    const onIn = jest.fn();
    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={onIn} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.type(drawn.getByLabelText('Password'), 'hunter2');
    await userEvent.press(drawn.getByText('Sign in'));

    await waitFor(() => {
      expect(drawn.getByText('No.')).toBeTruthy();
    });
    expect(onIn).not.toHaveBeenCalled();
  });

  it('offers a way back to the other faces', async () => {
    const onBack = jest.fn();
    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={onBack} />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByText('Someone else'));

    expect(onBack).toHaveBeenCalled();
  });

  it('offers a passkey instead of the password', async () => {
    installPlatform(aFakePlatform({ serverAddress: () => 'https://valence.example.com' }));

    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByRole('button', { name: 'Use a passkey instead' })).toBeTruthy();
  });

  it('offers no passkey where the server is reached at an address passkeys cannot work at', async () => {
    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(drawn.queryByRole('button', { name: 'Use a passkey instead' })).toBeNull();
    expect(drawn.getByText('Sign in')).toBeTruthy();
  });

  it('asks for a reset link for the face that was picked, back to the reset page on its server', async () => {
    jest.mocked(askForPasswordReset).mockResolvedValue(true);

    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByText('Forgot your password?'));

    expect(await drawn.findByText(/If Dan has an email address on their account/)).toBeTruthy();
    expect(askForPasswordReset).toHaveBeenCalledWith(
      { profileId: A_FACE.id },
      'http://one.local:8420/reset-password',
    );
  });

  it('says so when the link could not be asked for', async () => {
    jest.mocked(askForPasswordReset).mockResolvedValue(false);

    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByText('Forgot your password?'));

    expect(await drawn.findByText('Something went wrong. Try again.')).toBeTruthy();
    expect(drawn.getByText('Forgot your password?')).toBeTruthy();
  });

  it('says to ask the server admin where the server cannot email a reset link', async () => {
    jest.mocked(fetchServerBuildInfo).mockResolvedValue({ features: [], canResetPassword: false });

    const drawn = await render(
      <AskForThePassword profile={A_FACE} onIn={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(
      await drawn.findByText('Forgot your password? Ask your server admin for a new one.'),
    ).toBeTruthy();
    expect(drawn.queryByText('Forgot your password?')).toBeNull();
  });
});
