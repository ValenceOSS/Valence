import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PinFieldPage } from './PinFieldPage';

describe('PinFieldPage', () => {
  it('draws its sections', () => {
    render(<PinFieldPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
