import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PinPad } from './PinPad';

describe('PinPad', () => {
  it('draws a key for every digit and one to take the last away', () => {
    render(<PinPad deleteLabel="Delete" onDigit={vi.fn()} onDelete={vi.fn()} disabled={false} />);

    for (const digit of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) {
      expect(screen.getByRole('button', { name: digit })).toBeInTheDocument();
    }

    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(11);
  });

  it('says which digit was pressed', async () => {
    const onDigit = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<PinPad deleteLabel="Delete" onDigit={onDigit} onDelete={vi.fn()} disabled={false} />);

    await user.click(screen.getByRole('button', { name: '7' }));
    await user.click(screen.getByRole('button', { name: '0' }));

    expect(onDigit).toHaveBeenNthCalledWith(1, '7');
    expect(onDigit).toHaveBeenNthCalledWith(2, '0');
  });

  it('takes the last digit away', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<PinPad deleteLabel="Delete" onDigit={vi.fn()} onDelete={onDelete} disabled={false} />);

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('takes nothing while a PIN is being checked', async () => {
    const onDigit = vi.fn();
    const onDelete = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(<PinPad deleteLabel="Delete" onDigit={onDigit} onDelete={onDelete} disabled />);

    expect(screen.getByRole('button', { name: '5' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: '5' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onDigit).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('leaves the focus where it was when a key is pressed', () => {
    render(<PinPad deleteLabel="Delete" onDigit={vi.fn()} onDelete={vi.fn()} disabled={false} />);

    expect(fireEvent.pointerDown(screen.getByRole('button', { name: '3' }))).toBe(false);
    expect(fireEvent.pointerDown(screen.getByRole('button', { name: 'Delete' }))).toBe(false);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PinPad.displayName).toBe('PinPad');
  });
});
