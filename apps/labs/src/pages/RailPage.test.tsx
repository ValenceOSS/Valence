import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RailPage } from './RailPage';

describe('RailPage', () => {
  it('draws its sections', () => {
    render(<RailPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
