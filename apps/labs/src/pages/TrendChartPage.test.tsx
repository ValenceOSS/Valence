import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrendChartPage } from './TrendChartPage';

describe('TrendChartPage', () => {
  it('draws its sections', () => {
    render(<TrendChartPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
