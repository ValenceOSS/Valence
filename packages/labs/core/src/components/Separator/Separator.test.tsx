import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Separator } from './Separator';

describe('Separator', () => {
  it('divides content and says which way', () => {
    render(<Separator orientation="vertical" />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('can carry words in its middle', () => {
    render(<Separator label="or" />);
    expect(screen.getByText('or')).toBeInTheDocument();
  });
});
