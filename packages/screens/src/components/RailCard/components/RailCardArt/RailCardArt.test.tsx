import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RailCardArt } from './RailCardArt';

describe('RailCardArt', () => {
  it('rests as its picture, named with what is new about it', async () => {
    const onSelect = vi.fn();

    render(<RailCardArt title="Heat" flag="New" imageUrl="/heat.jpg" onSelect={onSelect} />);

    expect(screen.getByText('New')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Heat, New' }));

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('draws its logo, and its name where the logo will not load', () => {
    const { container } = render(
      <RailCardArt title="Heat" logoUrl="/logo.png" onSelect={vi.fn()} />,
    );
    const logo = container.querySelector('img[src="/logo.png"]');

    expect(screen.queryByText('Heat')).not.toBeInTheDocument();

    if (logo !== null) {
      fireEvent.error(logo);
    }

    expect(screen.getByText('Heat')).toBeInTheDocument();
  });

  it('shows how far through it somebody is', () => {
    render(<RailCardArt title="Heat" watchedFraction={0.25} onSelect={vi.fn()} />);

    expect(screen.getByRole('progressbar', { name: 'Watched' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RailCardArt.displayName).toBe('RailCardArt');
  });
});
