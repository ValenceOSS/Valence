import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BreadcrumbsPage } from './BreadcrumbsPage';

describe('BreadcrumbsPage', () => {
  it('draws its sections', () => {
    render(<BreadcrumbsPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
