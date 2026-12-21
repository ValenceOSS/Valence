import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhotoViewerPage } from './PhotoViewerPage';

describe('PhotoViewerPage', () => {
  it('draws its sections', () => {
    render(<PhotoViewerPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
