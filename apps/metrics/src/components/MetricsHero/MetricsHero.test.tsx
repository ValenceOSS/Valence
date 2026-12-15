import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MetricsHero } from '@ValenceMetrics/components/MetricsHero/MetricsHero';

vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => '/') }));

describe('MetricsHero', () => {
  it('heads the page with its name, a line about it and where to go next', () => {
    render(
      <MetricsHero title="Statistics" description="The totals." actions={<span>Next</span>} />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Statistics' })).toBeInTheDocument();
    expect(screen.getByText('The totals.')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MetricsHero.displayName).toBe('MetricsHero');
  });
});
