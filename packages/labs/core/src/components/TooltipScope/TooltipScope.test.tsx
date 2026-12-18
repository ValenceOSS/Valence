import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TooltipScope } from './TooltipScope';

describe('TooltipScope', () => {
  it('holds what it wraps', () => {
    render(<TooltipScope>Toolbar</TooltipScope>);
    expect(screen.getByText('Toolbar')).toBeInTheDocument();
  });
});
