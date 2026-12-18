import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RichTextInputPage } from './RichTextInputPage';

describe('RichTextInputPage', () => {
  it('draws its sections', () => {
    render(<RichTextInputPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
