import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProgressPage } from './ProgressPage';

describe('ProgressPage', () => {
  it('draws its sections', () => {
    render(<ProgressPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
