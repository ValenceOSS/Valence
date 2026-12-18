import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyStatePage } from './EmptyStatePage';

describe('EmptyStatePage', () => {
  it('draws its sections', () => {
    render(<EmptyStatePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
