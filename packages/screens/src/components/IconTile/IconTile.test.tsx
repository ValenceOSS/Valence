import { render } from '@testing-library/react';
import { Film as FilmIcon } from '@keyline-icons/react/fill';
import { describe, expect, it } from 'vitest';
import { IconTile } from './IconTile';

describe('IconTile', () => {
  it('tints itself with the colour it is given, drawing its icon in it', () => {
    const { container } = render(<IconTile of={FilmIcon} colour="rgb(10, 20, 30)" />);
    const tile = container.firstElementChild;

    expect(tile).toHaveStyle({ color: 'rgb(10, 20, 30)' });
    expect(tile?.querySelector('svg')).not.toBeNull();
  });

  it('is quiet grey where it has no colour of its own', () => {
    const { container } = render(<IconTile of={FilmIcon} colour={null} />);

    expect(container.firstElementChild).toHaveClass('text-text-muted');
  });

  it('shows a mark of its own in place of an icon, in its colour', () => {
    const { container } = render(<IconTile of="qbittorrent" colour="rgb(10, 20, 30)" />);
    const tile = container.firstElementChild;

    expect(tile).toHaveStyle({ color: 'rgb(10, 20, 30)' });
    expect(tile?.querySelector('svg')).toBeNull();
    expect(tile?.querySelector('span')?.style.maskImage).toContain('qbittorrent');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(IconTile.displayName).toBe('IconTile');
  });
});
