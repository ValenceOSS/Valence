import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RailCardPress } from './RailCardPress';

describe('RailCardPress', () => {
  it('is a link where the card has an address, and still tells its caller', async () => {
    const onSelect = vi.fn();

    render(
      <RailCardPress href="/films/heat" onSelect={onSelect}>
        Heat
      </RailCardPress>,
    );

    const link = screen.getByRole('link', { name: 'Heat' });

    expect(link).toHaveAttribute('href', '/films/heat');

    await userEvent.click(link);

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('is a button, named as asked, where the card has no address', async () => {
    const onSelect = vi.fn();

    render(
      <RailCardPress label="Heat, New" onSelect={onSelect}>
        Heat
      </RailCardPress>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Heat, New' }));

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RailCardPress.displayName).toBe('RailCardPress');
  });
});
