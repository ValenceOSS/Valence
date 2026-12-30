import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvatarBorder } from './AvatarBorder';

describe('AvatarBorder', () => {
  it('wears the border chosen around the picture', () => {
    const { container } = render(
      <AvatarBorder kind="ring" colour="#ff0000">
        <span>Face</span>
      </AvatarBorder>,
    );

    const border = container.firstElementChild;

    expect(screen.getByText('Face')).toBeInTheDocument();
    expect(border).toHaveAttribute('data-border', 'ring');
    expect(border).toHaveStyle({ background: '#ff0000' });
  });

  it('draws nothing around it without a border', () => {
    const { container } = render(
      <AvatarBorder kind={null} colour="#ff0000">
        <span>Face</span>
      </AvatarBorder>,
    );

    expect(container.firstElementChild).toHaveAttribute('data-border', 'none');
    expect(container.firstElementChild?.getAttribute('style') ?? '').toBe('');
  });
});
