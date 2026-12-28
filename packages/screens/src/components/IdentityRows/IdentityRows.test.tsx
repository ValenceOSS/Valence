import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { colourName } from '@ValenceClient/profiles/colourName';
import { NAME_MAX } from '@ValenceContracts/schemas/ViewerProfile';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type { KeptFaceEditorProps } from '@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor.types';
import { IdentityRows } from './IdentityRows';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: vi.fn() }));
vi.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: vi.fn() }));
vi.mock('@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor', () => ({
  KeptFaceEditor: ({ isOpen }: KeptFaceEditorProps) => (isOpen ? <p>The picture editor</p> : null),
}));

const PROFILE = aViewerProfile({ id: 'dan', name: 'Dan', colour: '#e8503a' });

const AMBER = '#e8a33a';

const GREEN = '#3ac47d';

const VIOLET = '#8b5ce8';

const change = vi.fn<(part: ProfileChange) => Promise<boolean>>();

/**
 * Draws the rows and waits for the profile watching to be read into them.
 *
 * @param onKept - Told when a change was kept.
 * @returns The name field, and a way to take the rows down.
 */
const drawn = async (onKept?: () => void) => {
  const { unmount } = renderInAnAddress(
    <IdentityRows {...(onKept === undefined ? {} : { onKept })} />,
  );
  const field = await screen.findByDisplayValue('Dan');

  return { field, unmount };
};

beforeEach(() => {
  notify.failed.mockReset();
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
  vi.mocked(fetchProfileList)
    .mockReset()
    .mockResolvedValue({ profiles: [PROFILE], chosenProfileId: PROFILE.id });
});

describe('IdentityRows', () => {
  it('shows the name of the profile watching in the field', async () => {
    const { field } = await drawn();

    expect(field).toHaveAccessibleName('Display name');
    expect(field).toBeEnabled();
  });

  it('keeps a new name when Enter is pressed, and not with each letter typed', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.type(field, 'Marques');

    expect(change).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');

    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith({ name: 'Marques' });
  });

  it('keeps a new name when the field is left', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.type(field, 'Marques');
    await user.tab();

    expect(change).toHaveBeenCalledWith({ name: 'Marques' });
  });

  it('keeps a name without the spaces around it', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.type(field, '  Marques  ');
    await user.keyboard('{Enter}');

    expect(change).toHaveBeenCalledWith({ name: 'Marques' });
  });

  it('sends nothing for an empty name', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.tab();

    expect(change).not.toHaveBeenCalled();
  });

  it('sends nothing for a name of spaces alone', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.type(field, '   ');
    await user.keyboard('{Enter}');

    expect(change).not.toHaveBeenCalled();
  });

  it('sends nothing where the name was typed out the same again', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.type(field, 'Dan');
    await user.keyboard('{Enter}');

    expect(change).not.toHaveBeenCalled();
  });

  it('sends nothing where the field is left without anything typed', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.click(field);
    await user.tab();

    expect(change).not.toHaveBeenCalled();
  });

  it('puts the old name back when Escape is pressed, and keeps nothing after it', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.type(field, 'Marques');
    await user.keyboard('{Escape}');

    expect(field).toHaveValue('Dan');

    await user.tab();

    expect(change).not.toHaveBeenCalled();
  });

  it('cuts a name short at the longest a name may be', async () => {
    const user = userEvent.setup();
    const { field } = await drawn();

    await user.clear(field);
    await user.type(field, 'x'.repeat(NAME_MAX + 6));

    expect(field).toHaveValue('x'.repeat(NAME_MAX));

    await user.keyboard('{Enter}');

    expect(change).toHaveBeenCalledWith({ name: 'x'.repeat(NAME_MAX) });
  });

  it('sends a colour once it has settled, and only the last of several chosen quickly', async () => {
    await drawn();
    vi.useFakeTimers();

    try {
      fireEvent.click(screen.getByRole('radio', { name: colourName(AMBER) }));
      fireEvent.click(screen.getByRole('radio', { name: colourName(GREEN) }));
      fireEvent.click(screen.getByRole('radio', { name: colourName(VIOLET) }));

      act(() => {
        vi.advanceTimersByTime(499);
      });

      expect(change).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });

      expect(change).toHaveBeenCalledTimes(1);
      expect(change).toHaveBeenCalledWith({ colour: VIOLET });
    } finally {
      vi.useRealTimers();
    }
  });

  it('sends a colour still settling when the rows are taken down', async () => {
    const { unmount } = await drawn();

    vi.useFakeTimers();

    try {
      fireEvent.click(screen.getByRole('radio', { name: colourName(GREEN) }));

      expect(change).not.toHaveBeenCalled();

      unmount();

      expect(change).toHaveBeenCalledTimes(1);
      expect(change).toHaveBeenCalledWith({ colour: GREEN });
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not send a settled colour again when the rows are taken down', async () => {
    const { unmount } = await drawn();

    vi.useFakeTimers();

    try {
      fireEvent.click(screen.getByRole('radio', { name: colourName(GREEN) }));

      act(() => {
        vi.advanceTimersByTime(500);
      });

      unmount();

      expect(change).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('says so where a change could not be saved', async () => {
    const user = userEvent.setup();

    change.mockResolvedValue(false);

    const onKept = vi.fn();
    const { field } = await drawn(onKept);

    await user.clear(field);
    await user.type(field, 'Marques');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Couldn’t save your changes.');
    });
    expect(onKept).not.toHaveBeenCalled();
  });

  it('is told when a change was kept', async () => {
    const user = userEvent.setup();
    const onKept = vi.fn();
    const { field } = await drawn(onKept);

    await user.clear(field);
    await user.type(field, 'Marques');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(onKept).toHaveBeenCalledTimes(1);
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it('opens the picture editor when the face beside the name is pressed', async () => {
    const actor = userEvent.setup();

    await drawn();

    expect(screen.queryByText('The picture editor')).not.toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Change picture' }));

    expect(screen.getByText('The picture editor')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(IdentityRows.displayName).toBe('IdentityRows');
  });
});
