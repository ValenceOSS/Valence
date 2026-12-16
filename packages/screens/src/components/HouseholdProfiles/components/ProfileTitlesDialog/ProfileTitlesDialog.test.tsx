import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { fetchProfileTitles } from '@ValenceClient/profiles/fetchProfileTitles';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { say } from '@ValenceI18n/say';
import { ProfileTitlesDialog } from './ProfileTitlesDialog';
import type { ProfileTitlesDialogProps } from './ProfileTitlesDialog.types';

vi.mock('@ValenceClient/profiles/fetchProfileTitles', () => ({ fetchProfileTitles: vi.fn() }));

const held = vi.mocked(fetchProfileTitles);

const KID = aViewerProfile({
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Kid',
  isOwner: false,
});

const draw = (change: Partial<ProfileTitlesDialogProps> = {}) => {
  const onClose = vi.fn();

  renderInAnAddress(
    <ProfileTitlesDialog profile={KID} effect="deny" onClose={onClose} {...change} />,
  );

  return { onClose, actor: userEvent.setup() };
};

beforeEach(() => {
  held.mockReset().mockResolvedValue([]);
});

describe('ProfileTitlesDialog', () => {
  it('holds what the profile is blocked from, and says so', async () => {
    draw({ effect: 'deny' });

    const dialog = await screen.findByRole('dialog', {
      name: say('phone.theAccount.parentalControls.blockedTitles'),
    });

    expect(
      within(dialog).getByRole('heading', {
        name: say('phone.theAccount.parentalControls.blockedTitles'),
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        say('screens.householdProfiles.nameCannotWatchThese', { name: 'Kid' }),
      ),
    ).toBeInTheDocument();
    expect(
      await within(dialog).findByText(
        say('phone.theAccount.parentalControls.nothingIsBlockedForName', { name: 'Kid' }),
      ),
    ).toBeInTheDocument();
  });

  it('holds what the profile is allowed past its age limits, and says so', async () => {
    draw({ effect: 'allow' });

    const dialog = await screen.findByRole('dialog', {
      name: say('phone.theAccount.parentalControls.allowedTitles'),
    });

    expect(
      within(dialog).getByRole('heading', {
        name: say('phone.theAccount.parentalControls.allowedTitles'),
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(say('screens.householdProfiles.nameCanWatchThese', { name: 'Kid' })),
    ).toBeInTheDocument();
    expect(
      await within(dialog).findByText(
        say('phone.theAccount.parentalControls.nothingIsAllowedForName', { name: 'Kid' }),
      ),
    ).toBeInTheDocument();
  });

  it('reads another account’s profile for an administrator', async () => {
    draw({ accountId: 'account-7' });

    await screen.findByRole('dialog', {
      name: say('phone.theAccount.parentalControls.blockedTitles'),
    });

    expect(held).toHaveBeenCalledWith(KID.id, 'account-7');
  });

  it('goes back to the parental controls from its back button', async () => {
    const { onClose, actor } = draw();

    const dialog = await screen.findByRole('dialog', {
      name: say('phone.theAccount.parentalControls.blockedTitles'),
    });

    await actor.click(within(dialog).getByRole('button', { name: say('common.back') }));

    expect(onClose).toHaveBeenCalled();
  });

  it('goes back to the parental controls once done', async () => {
    const { onClose, actor } = draw();

    const dialog = await screen.findByRole('dialog', {
      name: say('phone.theAccount.parentalControls.blockedTitles'),
    });

    await actor.click(within(dialog).getByRole('button', { name: say('common.done') }));

    expect(onClose).toHaveBeenCalled();
  });

  it('is closed while there is no profile', () => {
    draw({ profile: null });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(held).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProfileTitlesDialog.displayName).toBe('ProfileTitlesDialog');
  });
});
