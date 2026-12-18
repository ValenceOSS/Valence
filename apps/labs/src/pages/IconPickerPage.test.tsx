import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IconPickerPage } from './IconPickerPage';

describe('IconPickerPage', () => {
  it('draws its sections', () => {
    render(<IconPickerPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
