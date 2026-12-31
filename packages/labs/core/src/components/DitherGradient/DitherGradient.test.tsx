import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DitherGradient } from '@ValenceLabs/core/components/DitherGradient/DitherGradient';

const putImageData = vi.fn();

let see: (isInSight: boolean) => void = () => undefined;

class Sight {
  constructor(report: (entries: { isIntersecting: boolean }[]) => void) {
    see = (isInSight) => {
      report([{ isIntersecting: isInSight }]);
    };
  }

  observe(): void {
    see(true);
  }

  disconnect(): void {
    return undefined;
  }
}

const drawnOver = (ms: number): number => {
  putImageData.mockClear();
  act(() => {
    vi.advanceTimersByTime(ms);
  });

  return putImageData.mock.calls.length;
};

describe('DitherGradient', () => {
  const drawing = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', Sight);
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => ({
        createImageData: (width: number, height: number) => ({
          width,
          height,
          data: new Uint8ClampedArray(width * height * 4),
        }),
        putImageData,
      }),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();

    if (drawing !== undefined) {
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', drawing);
    }
  });

  it('draws on a canvas hidden from assistive technology', () => {
    const { container } = render(<DitherGradient isShown isFrozen />);

    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden');
  });

  it('draws about a dozen times a second while it is in sight', () => {
    render(<DitherGradient isShown />);

    const drawn = drawnOver(1000);

    expect(drawn).toBeGreaterThanOrEqual(9);
    expect(drawn).toBeLessThanOrEqual(12);
  });

  it('stops drawing out of sight and goes on once back in it', () => {
    render(<DitherGradient isShown />);
    see(false);

    expect(drawnOver(1000)).toBe(0);

    see(true);

    expect(drawnOver(1000)).toBeGreaterThan(0);
  });

  it('holds still when frozen', () => {
    render(<DitherGradient isShown isFrozen />);

    expect(drawnOver(1000)).toBe(0);
  });

  it('stops drawing once taken away', () => {
    const { unmount } = render(<DitherGradient isShown />);

    unmount();
    see(true);

    expect(drawnOver(1000)).toBe(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DitherGradient.displayName).toBe('DitherGradient');
  });
});
