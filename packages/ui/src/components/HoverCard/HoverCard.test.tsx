import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { HoverCard } from './HoverCard';

describe('HoverCard', () => {
  it('draws what it is about, and nothing more until a pointer rests on it', () => {
    render(<HoverCard detail="Encoded on the graphics card">VideoToolbox</HoverCard>);

    expect(screen.getByText('VideoToolbox')).toBeInTheDocument();
    expect(screen.queryByText('Encoded on the graphics card')).not.toBeInTheDocument();
  });

  it('says more once a pointer has rested on it', async () => {
    const user = userEvent.setup();

    render(<HoverCard detail="Encoded on the graphics card">VideoToolbox</HoverCard>);

    await user.hover(screen.getByText('VideoToolbox'));

    expect(await screen.findByText('Encoded on the graphics card')).toBeInTheDocument();
  });

  it('stands on the flat surface every floating panel shares', async () => {
    const user = userEvent.setup();

    render(<HoverCard detail="Encoded on the graphics card">VideoToolbox</HoverCard>);

    await user.hover(screen.getByText('VideoToolbox'));

    const card = (await screen.findByText('Encoded on the graphics card')).closest(
      '[data-slot="hover-card-content"]',
    );

    expect(card).toHaveClass('valence-menu');
    expect(card?.className).not.toContain('valence-glass');
  });

  it('breaks a long path anywhere it must, so it stays inside the card', async () => {
    const user = userEvent.setup();
    const path = 'C:\\Users\\you\\Downloads\\A.Very.Long.Release.Name.2026.2160p.WEB-DL.mkv';

    render(<HoverCard detail={path}>The folder</HoverCard>);
    await user.hover(screen.getByText('The folder'));

    expect((await screen.findByText(path)).closest('[data-slot="hover-card-content"]')).toHaveClass(
      '[overflow-wrap:anywhere]',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HoverCard.displayName).toBe('HoverCard');
  });
});
