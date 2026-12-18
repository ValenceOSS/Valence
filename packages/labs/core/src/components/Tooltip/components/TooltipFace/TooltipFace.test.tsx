import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TooltipFace } from './TooltipFace';

describe('TooltipFace', () => {
  it('says a name, with detail beneath it when there is some', () => {
    const { container } = render(<TooltipFace label="Play" detail="Starts from the beginning" />);
    expect(screen.getByText('Play')).toBeInTheDocument();
    expect(screen.getByText('Starts from the beginning')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-stacked', 'true');
  });
});
