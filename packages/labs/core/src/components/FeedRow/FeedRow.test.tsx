import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FeedRow } from './FeedRow';

describe('FeedRow', () => {
  it('says its title, when it came and what more there is, as one press', async () => {
    const onPress = vi.fn();

    render(
      <FeedRow title="Dune is here" when="2 min ago" detail="Ready to watch" onPress={onPress} />,
    );

    const row = screen.getByRole('button', { name: /Dune is here/u });

    expect(row).toHaveTextContent('2 min ago');
    expect(row).toHaveTextContent('Ready to watch');

    await userEvent.setup().click(row);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('marks it while it is unread, saying so to a screen reader', () => {
    render(<FeedRow title="Dune is here" unread unreadLabel="New" onPress={vi.fn()} />);

    const row = screen.getByRole('button', { name: /Dune is here/u });

    expect(row).toHaveAttribute('data-unread');
    expect(row).toHaveTextContent('New');
  });

  it('leaves the mark off once it is read', () => {
    render(<FeedRow title="Dune is here" unreadLabel="New" onPress={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Dune is here' })).not.toHaveAttribute('data-unread');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FeedRow.displayName).toBe('FeedRow');
  });
});
