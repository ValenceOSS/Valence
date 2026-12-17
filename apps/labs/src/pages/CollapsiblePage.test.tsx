import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CollapsiblePage } from './CollapsiblePage';

describe('CollapsiblePage', () => {
  it('draws its sections', () => {
    render(<CollapsiblePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
