import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RatingPage } from './RatingPage';

describe('RatingPage', () => {
  it('draws its sections', () => {
    render(<RatingPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
