import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScrollArea } from './ScrollArea';

describe('ScrollArea', () => {
  it('is a named region when it has a label', () => {
    render(<ScrollArea label="Episodes">Pilot</ScrollArea>);
    expect(screen.getByRole('region', { name: 'Episodes' })).toHaveTextContent('Pilot');
  });

  it('is a plain box without one', () => {
    render(<ScrollArea>Pilot</ScrollArea>);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
