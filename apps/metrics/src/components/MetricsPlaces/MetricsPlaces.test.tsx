import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePathname } from 'next/navigation';
import { MetricsPlaces } from '@ValenceMetrics/components/MetricsPlaces/MetricsPlaces';

vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => '/') }));

describe('MetricsPlaces', () => {
  it('lists the statistics site’s own pages', () => {
    render(<MetricsPlaces />);

    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Statistics' })).toHaveAttribute('href', '/');
  });

  it('marks the page that is open', () => {
    vi.mocked(usePathname).mockReturnValue('/about');

    render(<MetricsPlaces />);

    expect(screen.getByRole('link', { name: 'About this data' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MetricsPlaces.displayName).toBe('MetricsPlaces');
  });
});
