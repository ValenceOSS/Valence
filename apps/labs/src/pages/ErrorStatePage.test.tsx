import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ErrorStatePage } from './ErrorStatePage';

describe('ErrorStatePage', () => {
  it('draws its sections', () => {
    render(<ErrorStatePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
