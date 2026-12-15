import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DotField } from '@ValenceUI/DotField';

describe('DotField', () => {
  it('lays a hidden field of dots fading from the top by default', () => {
    const { container } = render(<DotField className="inset-0" />);
    const field = container.firstElementChild;

    expect(field).toHaveAttribute('aria-hidden', 'true');
    expect(field?.className).toContain('to_bottom');
    expect(field).toHaveClass('inset-0');
  });

  it('fades from the far top corner when asked', () => {
    const { container } = render(<DotField fadesFrom="topEnd" />);

    expect(container.firstElementChild?.className).toContain('ellipse_at_100%_0%');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DotField.displayName).toBe('DotField');
  });
});
