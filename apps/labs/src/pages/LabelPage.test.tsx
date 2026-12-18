import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LabelPage } from './LabelPage';

describe('LabelPage', () => {
  it('draws its sections', () => {
    render(<LabelPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
