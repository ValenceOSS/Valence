import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WayInBackground } from '@ValenceScreens/components/WayInBackground/WayInBackground';

describe('WayInBackground', () => {
  it('draws the picture an operator put behind the way in', () => {
    const { container } = render(<WayInBackground splashscreen="/api/splashscreen?v=1" />);

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/splashscreen?v=1');
  });

  it('draws no picture where there is none, rather than a broken one', () => {
    const { container } = render(<WayInBackground />);

    expect(container.querySelector('img')).toBeNull();
  });

  it('is hidden from anybody listening rather than read out as decoration', () => {
    const { container } = render(<WayInBackground splashscreen="/api/splashscreen" />);

    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it('takes no clicks, so it cannot swallow one meant for the form on top of it', () => {
    const { container } = render(<WayInBackground />);

    expect(container.firstElementChild?.className).toContain('pointer-events-none');
  });

  it('keeps its light within the page, so a page that fits the window does not scroll', () => {
    const { container } = render(<WayInBackground />);

    expect(container.firstElementChild).toHaveClass('absolute', 'inset-0', 'overflow-hidden');
  });

  it('glows in the most vivid colour of the picture pointed at', () => {
    const { container } = render(
      <WayInBackground lights={[{ color: '#808080' }, { color: '#ff0000', weight: 1 }]} />,
    );
    const glow = container.querySelector('[style*="--way-in-glow"]');

    expect(glow?.getAttribute('style')).toContain('--way-in-glow: #ff0000');
  });

  it("glows Valence's own blue where there is no picture to take a colour from", () => {
    const { container } = render(<WayInBackground />);
    const glow = container.querySelector('[style*="--way-in-glow"]');

    expect(glow?.getAttribute('style')).toContain('--way-in-glow: var(--color-accent)');
  });
});
