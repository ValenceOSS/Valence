import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpinnerPage } from './SpinnerPage';

describe('SpinnerPage', () => {
  it('draws its sections', () => {
    render(<SpinnerPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
