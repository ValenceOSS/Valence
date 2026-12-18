import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeparatorPage } from './SeparatorPage';

describe('SeparatorPage', () => {
  it('draws its sections', () => {
    render(<SeparatorPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
