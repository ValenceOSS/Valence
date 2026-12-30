import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, userEvent, waitFor } from '@testing-library/react-native';
import { signInAsProfile } from '@ValenceClient/profiles/fetchEveryone';
import { verifyTotp } from '@ValenceClient/session/auth';
import { holdTheSession } from '@ValenceTv/session/holdTheSession';
import { EnterPassword } from '@ValenceTv/screens/EnterPassword/EnterPassword';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { Leaving } from '@ValenceTv/components/Flight/Flight.types';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

jest.mock('@ValenceClient/session/auth', () => ({
  verifyTotp: jest.fn(),
  startDeviceGrant: jest.fn(() =>
    Promise.resolve({
      deviceCode: 'device-code',
      userCode: 'WDJB-MJHT',
      verificationUri: 'http://localhost:8420/device',
      verificationUriComplete: 'http://localhost:8420/device?user_code=WDJB-MJHT',
      intervalSeconds: 5,
      expiresInSeconds: 600,
    }),
  ),
  askWhetherTheDeviceMayIn: jest.fn(() => new Promise(() => undefined)),
}));

jest.mock('@ValenceClient/profiles/fetchEveryone', () => ({ signInAsProfile: jest.fn() }));

jest.mock('@ValenceTv/session/holdTheSession', () => ({
  holdTheSession: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('@ValenceTv/layout/whereOnScreen', () => ({
  whereOnScreen: () => Promise.resolve({ x: 10, y: 20, width: 200, height: 200 }),
}));

const JO: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Jo',
  colour: '#3a8ee8',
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
  mayRequest: true,
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
};

const drawEnterPassword = (
  told: { onSignedIn?: (from: Leaving) => Promise<boolean>; onBack?: () => void } = {},
) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <EnterPassword
        profile={JO}
        onSignedIn={told.onSignedIn ?? jest.fn(() => Promise.resolve(true))}
        onBack={told.onBack ?? jest.fn()}
        isArriving={false}
        onFaceAt={jest.fn()}
        onMarkAt={jest.fn()}
      />
    </QueryClientProvider>,
  );

const typeInto = async (
  field: string,
  words: string,
  drawn: Awaited<ReturnType<typeof drawEnterPassword>>,
) => {
  const [, box] = drawn.getAllByLabelText(field);

  if (box !== undefined) {
    await userEvent.clear(box);
    await userEvent.type(box, words);
  }
};

beforeEach(() => {
  jest.mocked(signInAsProfile).mockReset();
  jest.mocked(verifyTotp).mockReset();
  jest.mocked(holdTheSession).mockClear();
});

describe('EnterPassword', () => {
  it('asks the face that was picked for its password', async () => {
    const drawn = await drawEnterPassword();

    expect(drawn.getByText('Jo')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Password' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });

  it('signs in with the password and says where the face and mark are to fly on from', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'signedIn' });
    const onSignedIn = jest.fn(() => Promise.resolve(true));
    const drawn = await drawEnterPassword({ onSignedIn });

    await typeInto('Password', 'hunter2', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Sign in' }));

    expect(signInAsProfile).toHaveBeenCalledWith(JO.id, 'hunter2');
    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalledWith({
        face: { x: 10, y: 20, width: 200, height: 200 },
        mark: { x: 10, y: 20, width: 200, height: 200 },
      });
    });
    expect(holdTheSession).toHaveBeenCalledTimes(1);
  });

  it('says why a password was refused', async () => {
    jest
      .mocked(signInAsProfile)
      .mockResolvedValue({ kind: 'refused', reason: 'Incorrect password.' });
    const onSignedIn = jest.fn(() => Promise.resolve(true));
    const drawn = await drawEnterPassword({ onSignedIn });

    await typeInto('Password', 'wrong', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Sign in' }));

    expect(await drawn.findByText('Incorrect password.')).toBeTruthy();
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it('says the server could not be reached where who signed in cannot be read, and stops asking', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'signedIn' });
    const onSignedIn = jest.fn(() => Promise.resolve(false));
    const drawn = await drawEnterPassword({ onSignedIn });

    await typeInto('Password', 'hunter2', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Sign in' }));

    expect(
      await drawn.findByText('Couldn’t reach the server. Check that it’s running.'),
    ).toBeTruthy();
    expect(onSignedIn).toHaveBeenCalledTimes(1);
    expect(drawn.getByRole('button', { name: 'Sign in' })).not.toBeDisabled();
  });

  it('asks nothing more while a password is being checked', async () => {
    jest.mocked(signInAsProfile).mockReturnValue(new Promise(() => undefined));
    const drawn = await drawEnterPassword();

    await typeInto('Password', 'hunter2', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Sign in' }));

    expect(drawn.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
    expect(signInAsProfile).toHaveBeenCalledTimes(1);
  });

  it('asks for the code from an authenticator where the account wants one', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'needsCode' });
    jest.mocked(verifyTotp).mockResolvedValue(true);
    const onSignedIn = jest.fn(() => Promise.resolve(true));
    const drawn = await drawEnterPassword({ onSignedIn });

    await typeInto('Password', 'hunter2', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Sign in' }));

    expect(await drawn.findByRole('button', { name: 'Authenticator code' })).toBeTruthy();

    await typeInto('Authenticator code', '123456', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

    expect(verifyTotp).toHaveBeenCalledWith('123456');
    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalledTimes(1);
    });
  });

  it('starts the code box empty rather than holding the password', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'needsCode' });
    const drawn = await drawEnterPassword();

    await typeInto('Password', 'hunter2', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Sign in' }));
    await drawn.findByRole('button', { name: 'Authenticator code' });

    expect(drawn.queryByText('hunter2')).toBeNull();
    expect(drawn.queryByDisplayValue('hunter2')).toBeNull();
  });

  it('says so when the code is not right', async () => {
    jest.mocked(signInAsProfile).mockResolvedValue({ kind: 'needsCode' });
    jest.mocked(verifyTotp).mockResolvedValue(false);
    const drawn = await drawEnterPassword();

    await typeInto('Password', 'hunter2', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Sign in' }));
    await drawn.findByRole('button', { name: 'Authenticator code' });
    await typeInto('Authenticator code', '000000', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

    expect(await drawn.findByText('That code isn’t valid. Try the next one.')).toBeTruthy();
  });

  it('offers signing in from a phone beside the password', async () => {
    const drawn = await drawEnterPassword();

    expect(drawn.getByText('Sign in with your phone')).toBeTruthy();
    expect(await drawn.findByText('WDJB-MJHT')).toBeTruthy();
    expect(drawn.getAllByLabelText('Password').length).toBeGreaterThan(0);
  });

  it('goes back to pick someone else', async () => {
    const onBack = jest.fn();
    const drawn = await drawEnterPassword({ onBack });

    await userEvent.press(drawn.getByRole('button', { name: 'Someone else' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
