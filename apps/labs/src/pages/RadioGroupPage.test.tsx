import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RadioGroupPage } from './RadioGroupPage';

describe('RadioGroupPage', () => {
  it('draws its sections', () => {
    render(<RadioGroupPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
