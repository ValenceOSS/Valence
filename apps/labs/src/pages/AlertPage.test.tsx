import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AlertPage } from './AlertPage';

describe('AlertPage', () => {
  it('draws its sections', () => {
    render(<AlertPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
