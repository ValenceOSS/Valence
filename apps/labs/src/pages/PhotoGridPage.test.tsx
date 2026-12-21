import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhotoGridPage } from './PhotoGridPage';

describe('PhotoGridPage', () => {
  it('draws its sections', () => {
    render(<PhotoGridPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
