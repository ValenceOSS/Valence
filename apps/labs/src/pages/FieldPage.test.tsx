import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FieldPage } from './FieldPage';

describe('FieldPage', () => {
  it('draws its sections', () => {
    render(<FieldPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
