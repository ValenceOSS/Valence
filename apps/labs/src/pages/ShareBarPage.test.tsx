import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShareBarPage } from './ShareBarPage';

describe('ShareBarPage', () => {
  it('draws its sections', () => {
    render(<ShareBarPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
