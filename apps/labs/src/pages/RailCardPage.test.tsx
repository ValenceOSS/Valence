import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RailCardPage } from './RailCardPage';

describe('RailCardPage', () => {
  it('draws its sections', () => {
    render(<RailCardPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
