import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { IconPicker } from './IconPicker';

describe('IconPicker', () => {
  it('opens on the icons, with emoji a tab away', async () => {
    render(<IconPicker label="Library icon" value={null} onValueChange={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: 'Library icon' }));
    expect(await screen.findByRole('tab', { name: 'Icons' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Emoji' })).toBeInTheDocument();
  });

  it('removes the picked icon', async () => {
    const onValueChange = vi.fn();
    render(
      <IconPicker
        label="Library icon"
        value={{ kind: 'emoji', emoji: '🎬' }}
        onValueChange={onValueChange}
        removeLabel="Remove"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Library icon' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    expect(onValueChange).toHaveBeenCalledWith(null);
  });
});
