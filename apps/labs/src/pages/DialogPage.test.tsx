import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DialogPage } from './DialogPage';

describe('DialogPage', () => {
  it('draws its sections', () => {
    render(<DialogPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
