import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Sparkline } from './Sparkline';

describe('Sparkline', () => {
  it('is a small picture named by what it shows', () => {
    render(<Sparkline label="Streams today" points={[1, 3, 2]} />);
    expect(screen.getByRole('img', { name: 'Streams today' })).toBeInTheDocument();
  });
});
