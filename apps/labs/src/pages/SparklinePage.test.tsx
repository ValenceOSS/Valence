import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SparklinePage } from './SparklinePage';

describe('SparklinePage', () => {
  it('draws its sections', () => {
    render(<SparklinePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
