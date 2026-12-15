import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DitherGradient } from '@ValenceUI/DitherGradient';

describe('DitherGradient', () => {
  it('draws on a canvas hidden from assistive technology', () => {
    const { container } = render(<DitherGradient isShown isFrozen />);

    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DitherGradient.displayName).toBe('DitherGradient');
  });
});
