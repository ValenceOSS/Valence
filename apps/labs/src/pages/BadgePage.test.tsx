import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BadgePage } from './BadgePage';

describe('BadgePage', () => {
  it('draws its sections', () => {
    render(<BadgePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
