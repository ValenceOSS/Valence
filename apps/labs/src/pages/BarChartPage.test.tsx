import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarChartPage } from './BarChartPage';

describe('BarChartPage', () => {
  it('draws its sections', () => {
    render(<BarChartPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
