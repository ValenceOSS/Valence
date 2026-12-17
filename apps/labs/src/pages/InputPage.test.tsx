import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InputPage } from './InputPage';

describe('InputPage', () => {
  it('draws its sections', () => {
    render(<InputPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
