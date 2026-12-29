import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FileManagerPage } from './FileManagerPage';

describe('FileManagerPage', () => {
  it('draws its sections', () => {
    render(<FileManagerPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
