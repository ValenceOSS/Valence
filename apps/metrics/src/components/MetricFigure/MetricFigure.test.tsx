import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MetricFigure } from './MetricFigure';

describe('MetricFigure', () => {
  it('names the figure and qualifies it', () => {
    render(<MetricFigure label="Active servers" value="80" detail="In the last 30 days" />);

    expect(screen.getByRole('heading', { name: 'Active servers' })).toBeInTheDocument();
    expect(screen.getByText('80')).toBeInTheDocument();
    expect(screen.getByText('In the last 30 days')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MetricFigure.displayName).toBe('MetricFigure');
  });
});
