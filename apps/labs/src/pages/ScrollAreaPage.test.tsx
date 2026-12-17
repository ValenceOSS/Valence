import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScrollAreaPage } from './ScrollAreaPage';

describe('ScrollAreaPage', () => {
  it('draws its sections', () => {
    render(<ScrollAreaPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
