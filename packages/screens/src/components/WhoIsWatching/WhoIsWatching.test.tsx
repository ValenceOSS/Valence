import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { checkThePassword } from '@ValenceClient/profiles/checkThePassword';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { WhoIsWatching } from './WhoIsWatching';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

vi.mock('@ValenceClient/profiles/chooseProfile', () => ({ chooseProfile: vi.fn() }));
vi.mock('@ValenceClient/profiles/checkThePassword', () => ({ checkThePassword: vi.fn() }));

const chosen = vi.mocked(chooseProfile);

const checked = vi.mocked(checkThePassword);

const aProfile = (
  at: number,
  name: string,
  overrides: Partial<ViewerProfile> = {},
): ViewerProfile => ({
  id: `00000000-0000-4000-8000-${at.toString().padStart(12, '0')}`,
  name,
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
  isOwner: false,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const DAN = aProfile(1, 'Dan', { isOwner: true, hasPin: true });

const SAM = aProfile(2, 'Sam');

const draw = (onChosen = vi.fn(), onSignOut = vi.fn()) => {
  renderInAnAddress(
    <WhoIsWatching
      name="Valence"
      profiles={[DAN, SAM]}
      onChosen={onChosen}
      onSignOut={onSignOut}
    />,
  );

  return { onChosen, onSignOut, actor: userEvent.setup({ delay: null }) };
};

const pinField = () => screen.getByLabelText('PIN');

beforeEach(() => {
  chosen.mockReset().mockReturnValue(new Promise(() => undefined));
  checked.mockReset().mockResolvedValue(null);
});

describe('WhoIsWatching', () => {
  it('gives a face flying in from the way in its own face to land on, and no other', () => {
    renderInAnAddress(
      <WhoIsWatching
        name="Valence"
        profiles={[DAN, SAM]}
        arriving={SAM.id}
        onChosen={vi.fn()}
        onSignOut={vi.fn()}
      />,
    );

    const landings = document.querySelectorAll('[data-face-lands]');

    expect(landings).toHaveLength(1);
    expect(landings[0]?.closest('button')).toHaveTextContent('Sam');
  });

  it('lands a face flying in on the PIN it is asked for', () => {
    renderInAnAddress(
      <WhoIsWatching
        name="Valence"
        profiles={[DAN, SAM]}
        askingFor={DAN.id}
        arriving={DAN.id}
        onChosen={vi.fn()}
        onSignOut={vi.fn()}
      />,
    );

    expect(document.querySelectorAll('[data-face-lands]')).toHaveLength(1);
    expect(pinField()).toBeInTheDocument();
  });

  it('opens on the PIN of a profile somebody already picked', () => {
    renderInAnAddress(
      <WhoIsWatching
        name="Valence"
        profiles={[DAN, SAM]}
        askingFor={DAN.id}
        onChosen={vi.fn()}
        onSignOut={vi.fn()}
      />,
    );

    expect(pinField()).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dan’s profiles' })).not.toBeInTheDocument();
  });

  it('asks who is watching where the profile picked has no PIN', () => {
    renderInAnAddress(
      <WhoIsWatching
        name="Valence"
        profiles={[DAN, SAM]}
        askingFor={SAM.id}
        onChosen={vi.fn()}
        onSignOut={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText('PIN')).not.toBeInTheDocument();
  });

  it('shows a face for everybody on the account', () => {
    draw();

    expect(screen.getByRole('button', { name: /Dan/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sam/ })).toBeInTheDocument();
  });

  it('titles the faces by whose account it is, so it is told apart from the sign-in screen', () => {
    renderInAnAddress(
      <WhoIsWatching name="Valence" profiles={[DAN, SAM]} onChosen={vi.fn()} onSignOut={vi.fn()} />,
    );

    expect(screen.getByRole('heading', { name: 'Dan’s profiles' })).toBeInTheDocument();
  });

  it('asks who is watching where none of the profiles is the owner’s', () => {
    renderInAnAddress(
      <WhoIsWatching
        name="Valence"
        profiles={[SAM, aProfile(3, 'Alex')]}
        onChosen={vi.fn()}
        onSignOut={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Who’s watching?' })).toBeInTheDocument();
  });

  it('marks the faces that have a PIN, and only those', () => {
    draw();

    expect(screen.getAllByRole('img', { name: 'Has a PIN' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Dan/ })).toHaveAccessibleName(/Has a PIN/);
  });

  it('chooses a face without a PIN straight away', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: SAM });

    const { onChosen, actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Sam/ }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalledWith(SAM);
    });
    expect(chosen).toHaveBeenCalledWith(SAM.id, {});
  });

  it('asks for the PIN of a face that has one before asking the server anything', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));

    expect(pinField()).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dan' })).toBeInTheDocument();
    expect(chosen).not.toHaveBeenCalled();
  });

  it('waits for all four digits of a PIN before sending it', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: DAN });

    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '123');

    expect(chosen).not.toHaveBeenCalled();

    await actor.type(pinField(), '4');

    await waitFor(() => {
      expect(chosen).toHaveBeenCalledWith(DAN.id, { pin: '1234' });
    });
  });

  it('lights the ring of the face being pointed at and nobody else', () => {
    draw();

    fireEvent.pointerEnter(screen.getByRole('button', { name: /Sam/ }));

    expect(
      screen.getByRole('button', { name: /Sam/ }).querySelector('[data-slot="face-tile-ring"]'),
    ).toHaveAttribute('data-lit');
    expect(
      screen.getByRole('button', { name: /Dan/ }).querySelector('[data-slot="face-tile-ring"]'),
    ).not.toHaveAttribute('data-lit');
  });

  it('takes no more digits than a PIN has', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '123456');

    expect(pinField()).toHaveValue('1234');
  });

  it('keeps only the digits of what is typed into a PIN', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '12a34');

    expect(pinField()).toHaveValue('1234');
  });

  it('sends the PIN typed, and lets the profile in once it is right', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: DAN });

    const { onChosen, actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '1234');

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalledWith(DAN);
    });
    expect(chosen).toHaveBeenCalledWith(DAN.id, { pin: '1234' });
  });

  it('says the PIN was wrong, and empties it for another go', async () => {
    chosen.mockResolvedValue({ kind: 'needsPin', reason: 'That PIN isn’t right.' });

    const { onChosen, actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '9999');

    expect(await screen.findByText('That PIN isn’t right.')).toBeInTheDocument();
    expect(pinField()).toHaveValue('');
    expect(onChosen).not.toHaveBeenCalled();
  });

  it('says why where the server is making somebody wait', async () => {
    chosen.mockResolvedValue({ kind: 'waiting', reason: 'Too many tries. Wait a minute.' });

    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '9999');

    expect(await screen.findByText('Too many tries. Wait a minute.')).toBeInTheDocument();
  });

  it('says why a face was refused on the wall of faces', async () => {
    chosen.mockResolvedValue({ kind: 'refused', reason: 'Valence couldn’t be reached.' });

    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Sam/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Valence couldn’t be reached.');
    expect(screen.getByRole('heading', { name: 'Dan’s profiles' })).toBeInTheDocument();
  });

  describe('a PIN the owner must choose', () => {
    const toTheNewPin = async () => {
      chosen.mockResolvedValueOnce({
        kind: 'needsNewPin',
        reason: 'Others share this account, so your profile needs a PIN.',
      });

      const drawn = draw();

      await drawn.actor.click(screen.getByRole('button', { name: /Sam/ }));
      await screen.findByRole('heading', { name: 'Choose a PIN' });

      return drawn;
    };

    it('asks for one, saying why', async () => {
      await toTheNewPin();

      expect(
        screen.getByText('Others share this account, so your profile needs a PIN.'),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('New PIN')).toBeInTheDocument();
      expect(screen.queryByLabelText('Type the PIN again')).not.toBeInTheDocument();
    });

    it('asks for it again once it is typed in full', async () => {
      const { actor } = await toTheNewPin();

      await actor.type(screen.getByLabelText('New PIN'), '1234');

      expect(await screen.findByLabelText('Type the PIN again')).toHaveValue('');
    });

    it('says when the two do not match, and asks for the first again without sending them', async () => {
      const { actor } = await toTheNewPin();

      await actor.type(screen.getByLabelText('New PIN'), '1234');
      await actor.type(await screen.findByLabelText('Type the PIN again'), '1235');

      expect(await screen.findByText('Those PINs don’t match.')).toBeInTheDocument();
      expect(screen.getByLabelText('New PIN')).toHaveValue('');
      expect(chosen).toHaveBeenCalledTimes(1);
    });

    it('sends the new PIN once both match', async () => {
      const { onChosen, actor } = await toTheNewPin();

      chosen.mockResolvedValueOnce({ kind: 'chosen', profile: SAM });

      await actor.type(screen.getByLabelText('New PIN'), '2468');
      await actor.type(await screen.findByLabelText('Type the PIN again'), '2468');

      await waitFor(() => {
        expect(onChosen).toHaveBeenCalledWith(SAM);
      });
      expect(chosen).toHaveBeenLastCalledWith(SAM.id, { newPin: '2468' });
    });
  });

  describe('a profile that needs a PIN because of parental controls', () => {
    it('says so under its face', () => {
      renderInAnAddress(
        <WhoIsWatching
          name="Valence"
          profiles={[DAN, { ...SAM, needsAPin: true }]}
          onChosen={vi.fn()}
          onSignOut={vi.fn()}
        />,
      );

      expect(screen.getByText('PIN setup required')).toBeInTheDocument();
    });

    it('reads its name first, and that it needs a PIN only once', () => {
      renderInAnAddress(
        <WhoIsWatching
          name="Valence"
          profiles={[DAN, { ...SAM, needsAPin: true }]}
          onChosen={vi.fn()}
          onSignOut={vi.fn()}
        />,
      );

      expect(screen.getByRole('button', { name: /Sam/ })).toHaveAccessibleName(
        /^Sam(?!.*PIN setup required.*PIN setup required).*PIN setup required/u,
      );
    });

    it('asks for the account’s password first, saying why', async () => {
      chosen.mockResolvedValueOnce({ kind: 'needsPassword', reason: 'This profile needs a PIN.' });

      const { actor } = draw();

      await actor.click(screen.getByRole('button', { name: /Sam/ }));

      expect(await screen.findByText('This profile needs a PIN.')).toBeInTheDocument();
      expect(screen.getByLabelText('Password', { selector: 'input' })).toBeInTheDocument();
      expect(screen.queryByLabelText('New PIN')).not.toBeInTheDocument();
    });
  });

  describe('a forgotten PIN', () => {
    const toForgotten = async () => {
      const drawn = draw();

      await drawn.actor.click(screen.getByRole('button', { name: /Dan/ }));
      await drawn.actor.click(screen.getByRole('button', { name: 'Forgot PIN?' }));

      return drawn;
    };

    it('asks for the account’s password before a new PIN', async () => {
      await toForgotten();

      expect(
        screen.getByText('Enter the account’s password, then choose a new PIN for Dan.'),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Password', { selector: 'input' })).toBeInTheDocument();
      expect(screen.queryByLabelText('New PIN')).not.toBeInTheDocument();
    });

    it('will not go on without the password', async () => {
      await toForgotten();

      expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    });

    it('checks the password first, and asks for the new PIN once it is right', async () => {
      const { actor } = await toForgotten();

      await actor.type(screen.getByLabelText('Password', { selector: 'input' }), 'hunter2');
      await actor.click(screen.getByRole('button', { name: 'Continue' }));

      expect(await screen.findByLabelText('New PIN')).toBeInTheDocument();
      expect(checked).toHaveBeenCalledWith(DAN.id, 'hunter2');
      expect(chosen).not.toHaveBeenCalled();
    });

    it('lets the faces be chosen again after going back while the password is checked', async () => {
      checked.mockReturnValue(new Promise<string | null>(() => undefined));

      const { actor } = await toForgotten();

      await actor.type(screen.getByLabelText('Password', { selector: 'input' }), 'hunter2');
      await actor.click(screen.getByRole('button', { name: 'Continue' }));
      await actor.click(screen.getByRole('button', { name: 'Change profile' }));

      expect(screen.getByRole('button', { name: /Dan/ })).toBeEnabled();
    });

    it('says a wrong password under it at once, and stays on the password', async () => {
      checked.mockResolvedValue('Incorrect password.');

      const { actor } = await toForgotten();

      await actor.type(screen.getByLabelText('Password', { selector: 'input' }), 'wrong');
      await actor.click(screen.getByRole('button', { name: 'Continue' }));

      expect(await screen.findByText('Incorrect password.')).toBeInTheDocument();
      expect(screen.getByLabelText('Password', { selector: 'input' })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      expect(screen.queryByLabelText('New PIN')).not.toBeInTheDocument();
      expect(chosen).not.toHaveBeenCalled();
    });

    it('sends the password and the new PIN together', async () => {
      chosen.mockResolvedValue({ kind: 'chosen', profile: DAN });

      const { onChosen, actor } = await toForgotten();

      await actor.type(screen.getByLabelText('Password', { selector: 'input' }), 'hunter2');
      await actor.click(screen.getByRole('button', { name: 'Continue' }));
      await actor.type(await screen.findByLabelText('New PIN'), '5678');
      await actor.type(await screen.findByLabelText('Type the PIN again'), '5678');

      await waitFor(() => {
        expect(onChosen).toHaveBeenCalledWith(DAN);
      });
      expect(chosen).toHaveBeenCalledWith(DAN.id, { password: 'hunter2', newPin: '5678' });
    });

    it('says the password was wrong where only the new PIN could tell, and asks for the PIN again', async () => {
      chosen.mockResolvedValue({ kind: 'needsPin', reason: 'Incorrect password.' });

      const { actor } = await toForgotten();

      await actor.type(screen.getByLabelText('Password', { selector: 'input' }), 'wrong');
      await actor.click(screen.getByRole('button', { name: 'Continue' }));
      await actor.type(await screen.findByLabelText('New PIN'), '5678');
      await actor.type(await screen.findByLabelText('Type the PIN again'), '5678');

      expect(await screen.findByText('Incorrect password.')).toBeInTheDocument();
      expect(pinField()).toBeInTheDocument();
    });
  });

  it('goes back to the faces when somebody picked the wrong person', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '12');
    await actor.click(screen.getByRole('button', { name: 'Change profile' }));

    expect(screen.getByRole('heading', { name: 'Dan’s profiles' })).toBeInTheDocument();
    expect(screen.queryByLabelText('PIN')).not.toBeInTheDocument();
  });

  it('starts afresh on a face picked again after going back', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: /Dan/ }));
    await actor.type(pinField(), '12');
    await actor.click(screen.getByRole('button', { name: 'Change profile' }));
    await actor.click(screen.getByRole('button', { name: /Dan/ }));

    expect(pinField()).toHaveValue('');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(WhoIsWatching.displayName).toBe('WhoIsWatching');
  });

  it('lets whoever holds the device sign out without choosing anybody', async () => {
    const { onSignOut, actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(onSignOut).toHaveBeenCalled();
    expect(chosen).not.toHaveBeenCalled();
  });
});
