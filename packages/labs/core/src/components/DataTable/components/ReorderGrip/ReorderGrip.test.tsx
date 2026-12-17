import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReorderGrip } from './ReorderGrip';

describe('ReorderGrip', () => {
  it('moves its row with the arrow keys', async () => {
    const onMove = vi.fn(() => true);
    render(<ReorderGrip label="Move Heat" onMove={onMove} onGrab={() => undefined} />);
    screen.getByRole('button', { name: 'Move Heat' }).focus();
    await userEvent.keyboard('{ArrowDown}{ArrowUp}');
    expect(onMove).toHaveBeenNthCalledWith(1, 1);
    expect(onMove).toHaveBeenNthCalledWith(2, -1);
  });
});
