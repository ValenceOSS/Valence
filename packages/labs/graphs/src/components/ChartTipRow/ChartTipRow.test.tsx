import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartTipRow } from './ChartTipRow';

describe('ChartTipRow', () => {
  it('says a series and its value', () => {
    render(
      <ChartTipRow label="Plays" colour="#336699">
        12
      </ChartTipRow>,
    );
    expect(screen.getByText('Plays')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('leaves out the swatch of a series with no colour', () => {
    const { container } = render(<ChartTipRow label="Plays">12</ChartTipRow>);
    expect(container.querySelector('.rounded-\\[50\\%\\]')).toBeNull();
  });
});
