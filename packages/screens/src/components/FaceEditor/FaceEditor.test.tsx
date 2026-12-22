import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { FaceEditor } from './FaceEditor';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const PROFILE: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Marques',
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
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const START = { avatar: PROFILE.avatar, photo: null, colour: PROFILE.colour };

describe('FaceEditor', () => {
  it('opens on a picture of their own, keeping the face they have on its own tab', async () => {
    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: 'Use this picture' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Letter' }));

    expect(screen.getByRole('button', { name: 'Set it in Plus Jakarta Sans' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('forgets what was done to it when it was put away without using it', async () => {
    const editor = (isOpen: boolean) => (
      <FaceEditor
        isOpen={isOpen}
        onClose={vi.fn()}
        profile={PROFILE}
        start={START}
        onUse={vi.fn()}
      />
    );
    const drawn = renderInAnAddress(editor(true));

    await userEvent.click(screen.getByRole('button', { name: 'Letter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Set it in Manrope' }));
    drawn.rerender(editor(false));
    drawn.rerender(editor(true));
    await userEvent.click(screen.getByRole('button', { name: 'Letter' }));

    expect(screen.getByRole('button', { name: 'Set it in Plus Jakarta Sans' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('hands over the letter face it was changed to', async () => {
    const onUse = vi.fn();

    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={onUse} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Letter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Set it in Manrope' }));
    await userEvent.click(screen.getByRole('button', { name: 'Use this picture' }));

    await waitFor(() => {
      expect(onUse).toHaveBeenCalledWith({
        avatar: { kind: 'initial', font: 'manrope' },
        photo: null,
        colour: PROFILE.colour,
      });
    });
  });

  it('is put away without using anything', async () => {
    const onClose = vi.fn();
    const onUse = vi.fn();

    renderInAnAddress(
      <FaceEditor isOpen onClose={onClose} profile={PROFILE} start={START} onUse={onUse} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalled();
    expect(onUse).not.toHaveBeenCalled();
  });

  it('will not use a photo face before there is a photo', async () => {
    renderInAnAddress(
      <FaceEditor isOpen onClose={vi.fn()} profile={PROFILE} start={START} onUse={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Photo' }));

    expect(screen.getByRole('button', { name: 'Use this picture' })).toBeDisabled();
  });
});
