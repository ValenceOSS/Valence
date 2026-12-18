import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SkeletonPage } from './SkeletonPage';

describe('SkeletonPage', () => {
  it('draws its sections', () => {
    render(<SkeletonPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
