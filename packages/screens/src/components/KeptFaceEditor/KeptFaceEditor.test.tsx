import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { uploadProfilePhoto } from '@ValenceClient/profiles/fetchProfiles';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type {
  FaceChoice,
  FaceEditorProps,
} from '@ValenceScreens/components/FaceEditor/FaceEditor.types';
import { KeptFaceEditor } from './KeptFaceEditor';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

const offered = vi.hoisted((): { choice: FaceChoice } => ({
  choice: {
    avatar: { kind: 'drawn', style: 'bottts', seed: 'dan' },
    photo: null,
    colour: '#3a8ee8',
  },
}));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceClient/profiles/fetchProfiles', () => ({ uploadProfilePhoto: vi.fn() }));
vi.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: vi.fn() }));
vi.mock('@ValenceScreens/components/FaceEditor/FaceEditor', () => ({
  FaceEditor: ({ isOpen, onUse }: FaceEditorProps) =>
    isOpen ? (
      <button
        type="button"
        onClick={() => {
          onUse(offered.choice);
        }}
      >
        Use this face
      </button>
    ) : null,
}));

const PROFILE = aViewerProfile({ id: 'dan' });

const PHOTO = new File(['bytes'], 'face.png', { type: 'image/png' });

const A_PHOTO_FACE: FaceChoice = {
  avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false },
  photo: PHOTO,
  colour: '#3ac47d',
};

const A_DRAWN_FACE: FaceChoice = {
  avatar: { kind: 'drawn', style: 'bottts', seed: 'dan' },
  photo: null,
  colour: '#3a8ee8',
};

const change = vi.fn<(part: ProfileChange) => Promise<boolean>>();

/**
 * Draws the editor open, with whatever it is told kept to look at.
 *
 * @returns What it told its closing, its sending and its keeping.
 */
const drawn = () => {
  const told = {
    onClose: vi.fn<() => void>(),
    onSending: vi.fn<(photo: File | null) => void>(),
    onKept: vi.fn<() => void>(),
  };

  render(<KeptFaceEditor profile={PROFILE} isOpen {...told} />);

  return told;
};

beforeEach(() => {
  notify.failed.mockReset();
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
  vi.mocked(uploadProfilePhoto).mockReset().mockResolvedValue(null);
  offered.choice = A_DRAWN_FACE;
});

describe('KeptFaceEditor', () => {
  it('sends the photo of a face that has one, then keeps its avatar and colour', async () => {
    const user = userEvent.setup();

    offered.choice = A_PHOTO_FACE;

    const told = drawn();

    await user.click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(told.onKept).toHaveBeenCalledTimes(1);
    });
    expect(uploadProfilePhoto).toHaveBeenCalledWith('dan', PHOTO);
    expect(change).toHaveBeenCalledWith({ avatar: A_PHOTO_FACE.avatar, colour: '#3ac47d' });
    expect(vi.mocked(uploadProfilePhoto).mock.invocationCallOrder[0]).toBeLessThan(
      change.mock.invocationCallOrder[0] ?? 0,
    );
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it('keeps a face without a photo without sending one', async () => {
    const user = userEvent.setup();
    const told = drawn();

    await user.click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(told.onKept).toHaveBeenCalledTimes(1);
    });
    expect(uploadProfilePhoto).not.toHaveBeenCalled();
    expect(change).toHaveBeenCalledWith({ avatar: A_DRAWN_FACE.avatar, colour: '#3a8ee8' });
  });

  it('closes the moment a face is used', async () => {
    const user = userEvent.setup();
    const told = drawn();

    await user.click(screen.getByRole('button', { name: 'Use this face' }));

    expect(told.onClose).toHaveBeenCalledTimes(1);
  });

  it('tells which photo is being sent, then that nothing is once it has gone', async () => {
    const user = userEvent.setup();

    offered.choice = A_PHOTO_FACE;

    const told = drawn();

    await user.click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(told.onSending).toHaveBeenCalledTimes(2);
    });
    expect(told.onSending.mock.calls).toEqual([[PHOTO], [null]]);
  });

  it('says why a photo was refused, and keeps nothing', async () => {
    const user = userEvent.setup();

    vi.mocked(uploadProfilePhoto).mockResolvedValue('That picture is too large.');
    offered.choice = A_PHOTO_FACE;

    const told = drawn();

    await user.click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That picture is too large.');
    });
    expect(change).not.toHaveBeenCalled();
    expect(told.onKept).not.toHaveBeenCalled();
    expect(told.onSending).toHaveBeenLastCalledWith(null);
  });

  it('says so where the face could not be saved', async () => {
    const user = userEvent.setup();

    change.mockResolvedValue(false);

    const told = drawn();

    await user.click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Couldn’t save your changes.');
    });
    expect(told.onKept).not.toHaveBeenCalled();
  });

  it('draws no editor while it is closed', () => {
    render(
      <KeptFaceEditor profile={PROFILE} isOpen={false} onClose={vi.fn()} onSending={vi.fn()} />,
    );

    expect(screen.queryByRole('button', { name: 'Use this face' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(KeptFaceEditor.displayName).toBe('KeptFaceEditor');
  });
});
