import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NumberFieldPage } from './NumberFieldPage';

describe('NumberFieldPage', () => {
  it('draws its sections', () => {
    render(<NumberFieldPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
