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
});
