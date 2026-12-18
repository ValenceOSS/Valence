import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ComboboxPage } from './ComboboxPage';

describe('ComboboxPage', () => {
  it('draws its sections', () => {
    render(<ComboboxPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
