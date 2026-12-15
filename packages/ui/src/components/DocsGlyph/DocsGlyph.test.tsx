import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DocsGlyph } from '@ValenceUI/DocsGlyph';

describe('DocsGlyph', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<DocsGlyph />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DocsGlyph.displayName).toBe('DocsGlyph');
  });
});
