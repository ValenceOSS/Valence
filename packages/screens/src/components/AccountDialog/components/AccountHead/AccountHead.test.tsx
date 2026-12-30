import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { AccountHead } from './AccountHead';
import type { ProfileDraft } from '@ValenceScreens/components/ProfileStudio/ProfileStudio.types';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileList = { profiles: ViewerProfile[]; chosenProfileId: string | null };

const fetchProfileList = vi.hoisted(() => vi.fn<() => Promise<ProfileList>>());

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList }));

const PROFILE = aViewerProfile({ name: 'Marques', createdAt: '2026-03-15T12:00:00.000Z' });

/**
 * Draws the head of the account's list.
 *
 * @param onEdit - Told the face was pressed.
 * @param draft - What the profile is being changed to.
 * @returns What was rendered.
 */
const draw = (onEdit = vi.fn(), draft: ProfileDraft | null = null) =>
  render(<AccountHead marks={<Badge size="sm">Admin</Badge>} draft={draft} onEdit={onEdit} />, {
    wrapper: CacheScope,
  });

beforeEach(() => {
  fetchProfileList
    .mockReset()
    .mockResolvedValue({ profiles: [PROFILE], chosenProfileId: PROFILE.id });
});

describe('AccountHead', () => {
  it('names the profile watching, with the marks beside it', async () => {
    draw();

    expect(await screen.findByText('Marques')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });

  it('says since when the profile has been watching', async () => {
    draw();

    expect(await screen.findByText('Watching since March 2026')).toBeInTheDocument();
  });

  it('offers no face to press until the profile is read', () => {
    fetchProfileList.mockReturnValue(new Promise<ProfileList>(() => {}));

    draw();

    expect(screen.queryByRole('button', { name: 'Edit profile' })).not.toBeInTheDocument();
  });

  it('offers no picture editor to a profile that may not change its settings', async () => {
    const held = { ...PROFILE, mayChangeSettings: false };

    fetchProfileList.mockResolvedValue({ profiles: [held], chosenProfileId: held.id });

    draw();

    expect(await screen.findByText('Marques')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit profile' })).not.toBeInTheDocument();
  });

  it('opens where the profile is dressed up when the face is pressed', async () => {
    const onEdit = vi.fn();

    draw(onEdit);

    await userEvent.click(await screen.findByRole('button', { name: 'Edit profile' }));

    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('shows the draft while the profile is being dressed up', async () => {
    const { container } = draw(vi.fn(), {
      face: null,
      look: {
        border: { kind: 'glow', colour: '#ff0000', to: '#00ff00' },
        nameStyle: { font: 'manrope', colour: '#ff0000', to: null, effect: 'none' },
        theme: null,
      },
    });

    expect(await screen.findByText('Marques')).toHaveStyle({ color: '#ff0000' });
    expect(container.querySelector('[data-border="glow"]')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountHead.displayName).toBe('AccountHead');
  });
});
