import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { TooltipAt } from './TooltipAt';

describe('TooltipAt', () => {
  it('shows at a point within a box', () => {
    const within = createRef<HTMLDivElement>();
    render(<TooltipAt at={{ within, x: 10, y: 20 }} label="3 plays" />);
    expect(screen.getByText('3 plays')).toBeInTheDocument();
  });

  it('hides with no point', () => {
    render(<TooltipAt at={null} label="3 plays" />);
    expect(screen.queryByText('3 plays')).not.toBeInTheDocument();
  });
});
