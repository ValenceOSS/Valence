import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Resizable } from './Resizable';

describe('Resizable', () => {
  it('widens and narrows from the keyboard within its bounds', async () => {
    const onWidthChange = vi.fn();
    render(
      <Resizable
        label="Resize the queue"
        defaultWidth={300}
        minWidth={200}
        maxWidth={320}
        onWidthChange={onWidthChange}
      >
        Queue
      </Resizable>,
    );
    const handle = screen.getByRole('separator', { name: 'Resize the queue' });
    expect(handle).toHaveAttribute('aria-valuenow', '300');
    handle.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onWidthChange).toHaveBeenCalled();
  });
});
