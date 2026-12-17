import { render } from '@testing-library/react';
import { Film } from '@keyline-icons/react';
import { describe, expect, it } from 'vitest';
import { PickedGlyph } from './PickedGlyph';

describe('PickedGlyph', () => {
  it('draws the icon in its colour, hidden from readers', () => {
    const { container } = render(<PickedGlyph of={Film} colour="rgb(255, 0, 0)" />);
    const glyph = container.querySelector('svg');
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
    expect(glyph).toHaveStyle({ color: 'rgb(255, 0, 0)' });
  });
});
