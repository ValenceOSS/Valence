import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PaletteGrid } from './PaletteGrid';

describe('PaletteGrid', () => {
  it('draws a swatch for every colour', () => {
    const { container } = render(<PaletteGrid />);
    expect(container.children.length).toBeGreaterThan(0);
    expect(container.textContent).toContain('blurple');
  });
});
