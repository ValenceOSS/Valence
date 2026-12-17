import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DatePickerPage } from './DatePickerPage';

describe('DatePickerPage', () => {
  it('draws its sections', () => {
    render(<DatePickerPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
