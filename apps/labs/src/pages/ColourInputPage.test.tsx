import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ColourInputPage } from './ColourInputPage';

describe('ColourInputPage', () => {
  it('draws its sections', () => {
    render(<ColourInputPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
