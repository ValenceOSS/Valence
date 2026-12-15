import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DownloadGlyph } from '@ValenceUI/DownloadGlyph';

describe('DownloadGlyph', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<DownloadGlyph />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadGlyph.displayName).toBe('DownloadGlyph');
  });
});
