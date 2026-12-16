import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { AccountHead } from './AccountHead';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { KeptFaceEditorProps } from '@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor.types';

type ProfileList = { profiles: ViewerProfile[]; chosenProfileId: string | null };

const fetchProfileList = vi.hoisted(() => vi.fn<() => Promise<ProfileList>>());

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList }));

vi.mock('@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor', () => ({
  KeptFaceEditor: ({ isOpen, onClose, onKept }: KeptFaceEditorProps) =>
    isOpen ? (
      <div>
        <p>The picture editor</p>
        <Button
          onClick={() => {
            onKept?.();
          }}
        >
          Keep the picture
        </Button>
        <Button onClick={onClose}>Shut the editor</Button>
      </div>
    ) : null,
}));

const PROFILE = aViewerProfile({ name: 'Marques', createdAt: '2026-03-15T12:00:00.000Z' });

/**
 * Draws the head of the account's list.
 *
 * @param onKept - Told when a new face was kept.
 * @returns What was rendered.
 */
const draw = (onKept = vi.fn()) =>
  render(<AccountHead marks={<Badge size="sm">Admin</Badge>} onKept={onKept} />, {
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

    expect(await screen.findByText(/^Watching since .*2026$/)).toBeInTheDocument();
  });

  it('offers no face to press until the profile is read', () => {
    fetchProfileList.mockReturnValue(new Promise<ProfileList>(() => {}));

    draw();

    expect(screen.queryByRole('button', { name: 'Change picture' })).not.toBeInTheDocument();
  });

  it('offers no picture editor to a profile that may not change its settings', async () => {
    const held = { ...PROFILE, mayChangeSettings: false };

    fetchProfileList.mockResolvedValue({ profiles: [held], chosenProfileId: held.id });

    draw();

    expect(await screen.findByText('Marques')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change picture' })).not.toBeInTheDocument();
  });

  it('opens the picture editor when the face is pressed, and shuts it again', async () => {
    const actor = userEvent.setup();

    draw();

    expect(screen.queryByText('The picture editor')).not.toBeInTheDocument();

    await actor.click(await screen.findByRole('button', { name: 'Change picture' }));

    expect(screen.getByText('The picture editor')).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Shut the editor' }));

    expect(screen.queryByText('The picture editor')).not.toBeInTheDocument();
  });

  it('says when a new face was kept', async () => {
    const actor = userEvent.setup();
    const onKept = vi.fn();

    draw(onKept);

    await actor.click(await screen.findByRole('button', { name: 'Change picture' }));
    await actor.click(screen.getByRole('button', { name: 'Keep the picture' }));

    expect(onKept).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountHead.displayName).toBe('AccountHead');
  });
});
