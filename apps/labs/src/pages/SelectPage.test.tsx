import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SelectPage } from './SelectPage';

describe('SelectPage', () => {
  it('draws its sections', () => {
    render(<SelectPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
