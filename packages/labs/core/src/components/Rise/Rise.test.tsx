import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Rise } from './Rise';

describe('Rise', () => {
  it('rises a beat after the blocks before it', () => {
    render(
      <Rise step={2} className="flex">
        <p>Films</p>
      </Rise>,
    );
    const block = screen.getByText('Films').parentElement;
    expect(block).toHaveClass('flex');
    expect(block).toHaveStyle({ animationDelay: '140ms' });
  });

  it('passes on what names the block', () => {
    render(
      <Rise aria-label="Films" role="region">
        <p>Heat</p>
      </Rise>,
    );
    expect(screen.getByRole('region', { name: 'Films' })).toBeInTheDocument();
  });
});
