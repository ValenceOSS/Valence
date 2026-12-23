import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeFeatures } from './HomeFeatures';
import type * as Motion from 'motion/react';
import type { FeatureStageProps } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FeatureStage.types';

vi.mock(
  '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FeatureStage',
  () => ({
    FeatureStage: ({ shown, isRunning = false }: FeatureStageProps) => (
      <p>
        {shown.title} {isRunning ? 'running' : 'pictured'}
      </p>
    ),
  }),
);

vi.mock('motion/react', async (actual) => ({
  ...(await actual<typeof Motion>()),
  useInView: () => true,
}));

/**
 * Stands in for a browser on a device of a given kind.
 *
 * @param device - Whether its screen is wide, and whether it has a mouse or trackpad.
 */
const on = (device: { isWide: boolean; hasPointer: boolean }) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('pointer') ? device.hasPointer : device.isWide,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HomeFeatures', () => {
  it('runs the app in the window on a computer', () => {
    on({ isWide: true, hasPointer: true });
    render(<HomeFeatures />);

    expect(screen.getByText('Films and shows running')).toBeInTheDocument();
  });

  it('shows a picture of every kind on a phone, and runs nothing', () => {
    on({ isWide: false, hasPointer: false });
    render(<HomeFeatures />);

    expect(screen.getAllByText(/ pictured$/u)).toHaveLength(7);
    expect(screen.queryByText(/ running$/u)).toBeNull();
  });

  it('shows pictures on a tablet as wide as a computer', () => {
    on({ isWide: true, hasPointer: false });
    render(<HomeFeatures />);

    expect(screen.getByText('Films and shows pictured')).toBeInTheDocument();
  });

  it('lights the first kind of seven', () => {
    render(<HomeFeatures />);

    expect(screen.getByRole('button', { name: 'Films and shows' })).toHaveAttribute('aria-current');
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
  });

  it('scrolls to a kind when it is pressed', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(<HomeFeatures />);

    fireEvent.click(screen.getByRole('button', { name: 'Music' }));

    expect(scrollTo).toHaveBeenCalledTimes(1);
    scrollTo.mockRestore();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomeFeatures.displayName).toBe('HomeFeatures');
  });
});
