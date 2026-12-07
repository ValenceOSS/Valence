import { render } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiquidLogo } from './LiquidLogo';

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.graphics;
});

describe('LiquidLogo', () => {
  it('mounts a canvas hidden from assistive technology inside the wrapper', () => {
    const { container } = render(<LiquidLogo className="aspect-square w-full" />);
    const holder = container.firstElementChild;

    expect(holder).toHaveAttribute('aria-hidden', 'true');
    expect(holder).toHaveClass('aspect-square', 'w-full');
    expect(holder?.querySelector('canvas')).toBeInTheDocument();
  });

  it('unmounts cleanly when WebGL is unavailable', () => {
    const { unmount } = render(<LiquidLogo />);

    expect(unmount).not.toThrow();
  });

  it('draws nothing when the document is marked for software graphics', () => {
    document.documentElement.dataset.graphics = 'software';
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');

    render(<LiquidLogo />);

    expect(getContext).not.toHaveBeenCalled();
  });

  it('accepts reduced motion without throwing', () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <LiquidLogo />
      </MotionConfig>,
    );

    expect(container.querySelector('canvas')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LiquidLogo.displayName).toBe('LiquidLogo');
  });
});
