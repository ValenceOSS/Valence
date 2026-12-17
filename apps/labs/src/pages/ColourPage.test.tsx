import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ColourPage } from './ColourPage';

describe('ColourPage', () => {
  it('draws its sections', () => {
    render(<ColourPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
