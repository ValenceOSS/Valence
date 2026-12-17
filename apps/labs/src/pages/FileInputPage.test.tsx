import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FileInputPage } from './FileInputPage';

describe('FileInputPage', () => {
  it('draws its sections', () => {
    render(<FileInputPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
