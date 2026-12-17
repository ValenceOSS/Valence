import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListNote } from './ListNote';

describe('ListNote', () => {
  it('qualifies the facts above it', () => {
    render(<ListNote>Sizes are before transcoding.</ListNote>);
    expect(screen.getByText('Sizes are before transcoding.')).toBeInTheDocument();
  });
});
