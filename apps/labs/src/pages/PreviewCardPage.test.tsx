import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PreviewCardPage } from './PreviewCardPage';

describe('PreviewCardPage', () => {
  it('draws its sections', () => {
    render(<PreviewCardPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
