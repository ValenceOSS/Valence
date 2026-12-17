import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CodeBlockPage } from './CodeBlockPage';

describe('CodeBlockPage', () => {
  it('draws its sections', () => {
    render(<CodeBlockPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
