import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PLAIN_LOOK } from '@ValenceContracts/schemas/ProfileLook';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { ProfileStudio } from './ProfileStudio';
import type { ProfileDraft } from './ProfileStudio.types';

const PROFILE = aViewerProfile({ name: 'Marques', colour: '#e86a85' });

/**
 * Draws the studio around a draft it keeps, the way the account dialog does.
 *
 * @param onSeen - Told of each draft.
 * @param others - Told of saving, resetting and going back.
 * @returns Nothing; it draws.
 */
const Studio = ({
  onSeen,
  others,
}: {
  onSeen: (draft: ProfileDraft) => void;
  others: { onSave: () => void; onReset: () => void; onBack: () => void };
}) => {
  const [draft, setDraft] = useState<ProfileDraft>({ look: PLAIN_LOOK, face: null });

  return (
    <ProfileStudio
      profile={PROFILE}
      draft={draft}
      onDraft={(next) => {
        onSeen(next);
        setDraft(next);
      }}
      isChanged={JSON.stringify(draft.look) !== JSON.stringify(PLAIN_LOOK)}
      isSaving={false}
      {...others}
    />
  );
};
Studio.displayName = 'Studio';

/**
 * Draws the studio with nothing chosen yet.
 *
 * @returns The latest draft, and what was told of saving, resetting and going back.
 */
const draw = () => {
  const seen: { draft: ProfileDraft | null } = { draft: null };
  const others = { onSave: vi.fn(), onReset: vi.fn(), onBack: vi.fn() };

  render(
    <Studio
      onSeen={(draft) => {
        seen.draft = draft;
      }}
      others={others}
    />,
    { wrapper: CacheScope },
  );

  return { seen, others };
};

describe('ProfileStudio', () => {
  it('goes back to the list', async () => {
    const { others } = draw();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(others.onBack).toHaveBeenCalledOnce();
  });

  it("offers each border on the profile's own face, marking only the chosen one", async () => {
    draw();

    await userEvent.click(screen.getByRole('button', { name: 'Change border' }));

    expect(screen.getByRole('radio', { name: 'None' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Glow' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Colour, #e86a85' })).toBeInTheDocument();
  });

  it('chooses a border, and takes it away again from its tile', async () => {
    const { seen } = draw();

    await userEvent.click(screen.getByRole('button', { name: 'Change border' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Dashed' }));

    expect(seen.draft?.look.border?.kind).toBe('dashed');

    await userEvent.click(screen.getByRole('button', { name: 'Remove border' }));

    expect(seen.draft?.look.border).toBeNull();
  });

  it('styles the name with a gradient and a glow', async () => {
    const { seen } = draw();

    await userEvent.click(screen.getByRole('button', { name: 'Change name style' }));
    await userEvent.click(screen.getByRole('button', { name: 'Gradient' }));
    await userEvent.click(screen.getByRole('button', { name: 'Glow' }));

    expect(seen.draft?.look.nameStyle?.to).not.toBeNull();
    expect(seen.draft?.look.nameStyle?.effect).toBe('glow');
  });

  it('adds a theme from the profile colour, and removes it', async () => {
    const { seen } = draw();

    await userEvent.click(screen.getByRole('button', { name: 'Add a theme' }));

    expect(seen.draft?.look.theme?.from).toBe('#e86a85');
    expect(screen.getByRole('button', { name: 'Top colour, #e86a85' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));

    expect(seen.draft?.look.theme).toBeNull();
  });

  it('offers saving and resetting only once something has changed', async () => {
    const { others } = draw();

    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add a theme' }));

    const bar = screen.getByText('Careful — you have unsaved changes!').parentElement;

    expect(bar).not.toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(others.onSave).toHaveBeenCalledOnce();
    expect(others.onReset).toHaveBeenCalledOnce();
    expect(within(document.body).getByText('Edit profile')).toBeInTheDocument();
  });
});
