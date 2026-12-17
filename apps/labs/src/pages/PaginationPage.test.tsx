import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PaginationPage } from './PaginationPage';

describe('PaginationPage', () => {
  it('draws its sections', () => {
    render(<PaginationPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
