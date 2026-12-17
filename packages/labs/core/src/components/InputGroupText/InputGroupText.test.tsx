import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InputGroupText } from './InputGroupText';

describe('InputGroupText', () => {
  it('is fixed text readers skip, at the middle size on its own', () => {
    render(<InputGroupText>.valence.app</InputGroupText>);
    const text = screen.getByText('.valence.app');
    expect(text).toHaveAttribute('aria-hidden', 'true');
    expect(text).toHaveAttribute('data-size', 'md');
  });
});
