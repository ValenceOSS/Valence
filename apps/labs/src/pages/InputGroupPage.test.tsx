import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InputGroupPage } from './InputGroupPage';

describe('InputGroupPage', () => {
  it('draws its sections', () => {
    render(<InputGroupPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
