import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProfilePinDialog } from './ProfilePinDialog';

const draw = (onSave = vi.fn(() => Promise.resolve(true)), onClose = vi.fn()) => {
  render(<ProfilePinDialog name="Sam" isOpen onClose={onClose} onSave={onSave} />);

  return { onSave, onClose, actor: userEvent.setup({ delay: null }) };
};

const type = async (actor: ReturnType<typeof userEvent.setup>, pin: string, again: string) => {
  await actor.type(screen.getByLabelText('New PIN'), pin);
  await actor.type(await screen.findByLabelText('Type the PIN again'), again);
};

describe('ProfilePinDialog', () => {
  it('asks for the new PIN, saying whose it is', () => {
    draw();

    expect(screen.getByRole('dialog', { name: 'PIN for Sam' })).toBeInTheDocument();
    expect(screen.getByLabelText('New PIN')).toBeInTheDocument();
    expect(screen.queryByLabelText('Type the PIN again')).not.toBeInTheDocument();
  });

  it('asks for it again once it is typed in full', async () => {
    const { onSave, actor } = draw();

    await actor.type(screen.getByLabelText('New PIN'), '1357');

    expect(await screen.findByLabelText('Type the PIN again')).toHaveValue('');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('says why the PIN is asked for, where it is asked for first', () => {
    render(
      <ProfilePinDialog
        name="Dan"
        why="Choose one first."
        isOpen
        onClose={vi.fn()}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByText('Choose one first.')).toBeInTheDocument();
  });

  it('saves the PIN once it is typed the same twice, then closes', async () => {
    const { onSave, onClose, actor } = draw();

    await type(actor, '1357', '1357');

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(onSave).toHaveBeenCalledWith('1357');
  });

  it('says when the two do not match, asks for the first again, and saves nothing', async () => {
    const { onSave, actor } = draw();

    await type(actor, '1357', '1358');

    expect(await screen.findByText('Those PINs don’t match.')).toBeInTheDocument();
    expect(screen.getByLabelText('New PIN')).toHaveValue('');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('waits for all four digits before asking again', async () => {
    const { actor } = draw();

    await actor.type(screen.getByLabelText('New PIN'), '135');

    expect(screen.getByLabelText('New PIN')).toHaveValue('135');
    expect(screen.queryByLabelText('Type the PIN again')).not.toBeInTheDocument();
  });

  it('keeps only digits, and no more than four of them', async () => {
    const { actor } = draw();

    await actor.type(screen.getByLabelText('New PIN'), '12ab3456789');

    expect(screen.getByLabelText('New PIN')).toHaveValue('1234');
  });

  it('stays open where the PIN was not kept, asking for it afresh', async () => {
    const { onClose, actor } = draw(vi.fn(() => Promise.resolve(false)));

    await type(actor, '1357', '1357');

    expect(await screen.findByLabelText('New PIN')).toHaveValue('');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('starts empty each time it is closed and opened again', async () => {
    const onClose = vi.fn();
    const actor = userEvent.setup({ delay: null });
    const drawn = render(<ProfilePinDialog name="Sam" isOpen onClose={onClose} onSave={vi.fn()} />);

    await actor.type(screen.getByLabelText('New PIN'), '1357');
    await screen.findByLabelText('Type the PIN again');
    await actor.click(screen.getByRole('button', { name: 'Cancel' }));

    drawn.rerender(
      <ProfilePinDialog name="Sam" isOpen={false} onClose={onClose} onSave={vi.fn()} />,
    );
    drawn.rerender(<ProfilePinDialog name="Mia" isOpen onClose={onClose} onSave={vi.fn()} />);

    expect(await screen.findByLabelText('New PIN')).toHaveValue('');
  });

  it('closes without saving on Cancel', async () => {
    const { onSave, onClose, actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProfilePinDialog.displayName).toBe('ProfilePinDialog');
  });
});
