import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReorderGrip } from './ReorderGrip';

/**
 * Draws a grip for each of two rows that really move, as a table's rows do when one is moved.
 *
 * @returns The rows and their grips.
 */
const TwoRows = () => {
  const [order, setOrder] = useState(['Films', 'Shows']);

  return (
    <ol>
      {order.map((name) => (
        <li key={name}>
          <ReorderGrip
            label={`Move ${name}`}
            onMove={(by) => {
              const from = order.indexOf(name);
              const to = from + by;

              if (to < 0 || to >= order.length) {
                return false;
              }

              const next = order.filter((one) => one !== name);

              next.splice(to, 0, name);
              setOrder(next);

              return true;
            }}
          />
          {name}
        </li>
      ))}
    </ol>
  );
};

describe('ReorderGrip', () => {
  it('stands as a button named after the row it moves, saying the arrow keys move it', () => {
    render(<ReorderGrip label="Move Films" onMove={vi.fn(() => true)} />);

    expect(screen.getByRole('button', { name: 'Move Films' })).toHaveAttribute(
      'aria-keyshortcuts',
      'ArrowUp ArrowDown',
    );
  });

  it('moves its row up with the up arrow and down with the down arrow, and ignores other keys', () => {
    const onMove = vi.fn(() => true);

    render(<ReorderGrip label="Move Films" onMove={onMove} />);

    const grip = screen.getByRole('button', { name: 'Move Films' });

    fireEvent.keyDown(grip, { key: 'ArrowDown' });
    fireEvent.keyDown(grip, { key: 'ArrowUp' });
    fireEvent.keyDown(grip, { key: 'ArrowLeft' });

    expect(onMove.mock.calls).toEqual([[1], [-1]]);
  });

  it('keeps focus as its row moves', async () => {
    const user = userEvent.setup();

    render(<TwoRows />);

    act(() => {
      screen.getByRole('button', { name: 'Move Films' }).focus();
    });
    await user.keyboard('{ArrowDown}');

    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      'Shows',
      'Films',
    ]);
    expect(screen.getByRole('button', { name: 'Move Films' })).toHaveFocus();
  });

  it('does not choose the row it sits in when pressed', async () => {
    const onChoose = vi.fn();
    const user = userEvent.setup();

    render(
      <div onClick={onChoose}>
        <ReorderGrip label="Move Films" onMove={vi.fn(() => true)} />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'Move Films' }));

    expect(onChoose).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ReorderGrip.displayName).toBe('ReorderGrip');
  });
});
