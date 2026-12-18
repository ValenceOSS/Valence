import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartFigures } from './ChartFigures';

describe('ChartFigures', () => {
  it('sets each figure under its label', () => {
    render(
      <ChartFigures
        figures={[
          { label: 'Peak', value: '42 Mbps' },
          { label: 'Average', value: '18 Mbps', align: 'end' },
        ]}
      />,
    );
    expect(screen.getByText('Peak')).toBeInTheDocument();
    expect(screen.getByText('18 Mbps')).toBeInTheDocument();
  });
});
