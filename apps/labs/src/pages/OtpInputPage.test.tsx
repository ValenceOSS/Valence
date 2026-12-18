import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OtpInputPage } from './OtpInputPage';

describe('OtpInputPage', () => {
  it('draws its sections', () => {
    render(<OtpInputPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
