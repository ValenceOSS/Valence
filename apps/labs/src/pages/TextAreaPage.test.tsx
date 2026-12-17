import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextAreaPage } from './TextAreaPage';

describe('TextAreaPage', () => {
  it('draws its sections', () => {
    render(<TextAreaPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
