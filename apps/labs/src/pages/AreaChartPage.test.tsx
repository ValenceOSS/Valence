import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AreaChartPage } from './AreaChartPage';

describe('AreaChartPage', () => {
  it('draws its sections', () => {
    render(<AreaChartPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
