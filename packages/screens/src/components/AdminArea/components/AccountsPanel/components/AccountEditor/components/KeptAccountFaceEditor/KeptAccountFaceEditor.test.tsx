import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setAccountAvatar, setAccountPhoto } from '@ValenceClient/admin/fetchAccounts';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import type { Account } from '@ValenceContracts/schemas/Account';
import type {
  FaceChoice,
  FaceEditorProps,
} from '@ValenceScreens/components/FaceEditor/FaceEditor.types';
import { KeptAccountFaceEditor } from './KeptAccountFaceEditor';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

const offered = vi.hoisted((): { choice: FaceChoice } => ({
  choice: {
    avatar: { kind: 'drawn', style: 'bottts', seed: 'ada' },
    photo: null,
    colour: '#3a8ee8',
  },
}));

vi.mock('@ValenceUI/notify', () => ({ notify }));
vi.mock('@ValenceClient/admin/fetchAccounts', () => ({
  setAccountAvatar: vi.fn(),
  setAccountPhoto: vi.fn(),
}));
vi.mock('@ValenceScreens/components/FaceEditor/FaceEditor', () => ({
  FaceEditor: ({ isOpen, profile, start, onUse }: FaceEditorProps) =>
    isOpen ? (
      <div>
        <p>{`${profile.name}, as ${start.avatar.kind} on ${start.colour}`}</p>
        <p>{profile.pictureUrl}</p>
        <button
          type="button"
          onClick={() => {
            onUse(offered.choice);
          }}
        >
          Use this face
        </button>
      </div>
    ) : null,
}));

const PHOTO = new File(['bytes'], 'face.png', { type: 'image/png' });

const FRAME = { zoom: 1.5, x: 0.25, y: -0.25 };

const A_FRAMED_PHOTO_FACE: FaceChoice = {
  avatar: { kind: 'photo', isVideo: false, frame: FRAME, hasFramedPicture: true },
  photo: PHOTO,
  colour: '#3ac47d',
};

const A_DRAWN_FACE: FaceChoice = {
  avatar: { kind: 'drawn', style: 'bottts', seed: 'ada' },
  photo: null,
  colour: '#3a8ee8',
};

/**
 * An account an administrator might open, with whatever differs for the test.
 *
 * @param changes - What differs.
 * @returns The account.
 */
const anAccount = (changes: Partial<Account> = {}): Account => ({
  id: 'account-1',
  name: 'Ada',
  username: null,
  email: null,
  discordId: null,
  createdAt: '2026-03-15T12:00:00.000Z',
  isBanned: false,
  banReason: null,
  position: null,
  isAdministrator: false,
  face: {
    name: 'Ada',
    colour: '#8b5ce8',
    avatar: { kind: 'drawn', style: 'bottts', seed: 'ada' },
    updatedAt: '2026-04-01T00:00:00.000Z',
  },
  roles: [],
  canSignIn: true,
  lastSignedInAt: null,
  setup: { state: 'none', expiresAt: null },
  ...changes,
});

/**
 * Draws the editor open on an account, with whatever it is told kept to look at.
 *
 * @param account - The account it is opened on.
 * @returns What it told its closing, its sending and its keeping.
 */
const drawn = (account = anAccount()) => {
  const told = {
    onClose: vi.fn<() => void>(),
    onSending: vi.fn<(isSending: boolean) => void>(),
    onKept: vi.fn<() => void>(),
  };

  render(<KeptAccountFaceEditor account={account} isOpen {...told} />);

  return told;
};

beforeEach(() => {
  notify.failed.mockReset();
  vi.mocked(setAccountPhoto).mockReset().mockResolvedValue(null);
  vi.mocked(setAccountAvatar).mockReset().mockResolvedValue(null);
  offered.choice = A_DRAWN_FACE;
});

describe('KeptAccountFaceEditor', () => {
  it('opens on the account’s own face, colour and picture', () => {
    drawn();

    expect(screen.getByText('Ada, as drawn on #8b5ce8')).toBeInTheDocument();
    expect(
      screen.getByText('/api/admin/accounts/account-1/avatar?v=2026-04-01T00%3A00%3A00.000Z'),
    ).toBeInTheDocument();
  });

  it('opens on an initial in the first colour where the account has no face of its own', () => {
    drawn(anAccount({ face: null }));

    expect(screen.getByText('Ada, as initial on #e8503a')).toBeInTheDocument();
    expect(
      screen.getByText('/api/admin/accounts/account-1/avatar?v=2026-03-15T12%3A00%3A00.000Z'),
    ).toBeInTheDocument();
  });

  it('opens on the initial an account was given, in its colour', () => {
    drawn(
      anAccount({
        face: {
          name: 'Ada',
          colour: '#e8a33a',
          avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
          updatedAt: '2026-04-01T00:00:00.000Z',
        },
      }),
    );

    expect(screen.getByText('Ada, as initial on #e8a33a')).toBeInTheDocument();
  });

  it('closes the moment a face is used', async () => {
    const told = drawn();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Use this face' }));

    expect(told.onClose).toHaveBeenCalledOnce();
  });

  it('keeps a face without a photo on the account without sending one', async () => {
    const told = drawn();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(told.onKept).toHaveBeenCalledOnce();
    });
    expect(setAccountPhoto).not.toHaveBeenCalled();
    expect(setAccountAvatar).toHaveBeenCalledWith('account-1', {
      avatar: A_DRAWN_FACE.avatar,
      colour: '#3a8ee8',
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it('sends the photo of a face that has one, framed as it was framed, then keeps its avatar and colour', async () => {
    offered.choice = A_FRAMED_PHOTO_FACE;

    const told = drawn();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(told.onKept).toHaveBeenCalledOnce();
    });
    expect(setAccountPhoto).toHaveBeenCalledWith('account-1', PHOTO, FRAME);
    expect(setAccountAvatar).toHaveBeenCalledWith('account-1', {
      avatar: A_FRAMED_PHOTO_FACE.avatar,
      colour: '#3ac47d',
    });
    expect(vi.mocked(setAccountPhoto).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(setAccountAvatar).mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('says a face is on its way until it has been kept', async () => {
    const told = drawn();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(told.onKept).toHaveBeenCalledOnce();
    });
    expect(told.onSending.mock.calls).toEqual([[true], [false]]);
  });

  it('says a refused face is no longer on its way', async () => {
    vi.mocked(setAccountAvatar).mockResolvedValue({ message: 'That face could not be kept.' });
    const told = drawn();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(told.onSending).toHaveBeenLastCalledWith(false);
    });
  });

  it('says why a photo was refused, and keeps nothing more', async () => {
    vi.mocked(setAccountPhoto).mockResolvedValue({ message: 'That picture is too large.' });
    offered.choice = A_FRAMED_PHOTO_FACE;

    const told = drawn();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That picture is too large.');
    });
    expect(setAccountAvatar).not.toHaveBeenCalled();
    expect(told.onKept).not.toHaveBeenCalled();
  });

  it('says why the face was refused, and tells nobody it was kept', async () => {
    vi.mocked(setAccountAvatar).mockResolvedValue({ message: 'The server could not be reached.' });

    const told = drawn();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Use this face' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('The server could not be reached.');
    });
    expect(told.onKept).not.toHaveBeenCalled();
  });

  it('draws no editor while it is closed', () => {
    render(
      <KeptAccountFaceEditor
        account={anAccount()}
        isOpen={false}
        onClose={vi.fn()}
        onSending={vi.fn()}
        onKept={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Use this face' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(KeptAccountFaceEditor.displayName).toBe('KeptAccountFaceEditor');
  });
});
