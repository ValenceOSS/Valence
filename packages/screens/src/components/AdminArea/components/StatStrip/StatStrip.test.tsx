import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatStrip } from './StatStrip';

describe('StatStrip', () => {
  it('names each figure', () => {
    render(<StatStrip stats={[{ label: 'Items', value: '15' }]} />);

    expect(screen.getByText('Items')).toBeInTheDocument();
  });

  it('says each figure', () => {
    render(<StatStrip stats={[{ label: 'Items', value: '15' }]} />);

    expect(screen.getByText('15')).toBeInTheDocument();
  });

  it('reads as one instrument rather than four unrelated facts', () => {
    const { container } = render(
      <StatStrip
        stats={[
          { label: 'Items', value: '15' },
          { label: 'Libraries', value: '2' },
        ]}
      />,
    );

    expect(container.firstElementChild).toHaveClass('grid');
    expect(container.querySelectorAll('section.v-card')).toHaveLength(2);
    expect(screen.getAllByRole('heading')).toHaveLength(2);
  });

  it('draws a meter for a figure that is part of something larger', () => {
    render(<StatStrip stats={[{ label: 'Memory', value: '8 GB', fraction: 0.5 }]} />);

    expect(screen.getByRole('progressbar', { name: 'Memory' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
  });

  it('draws no meter for a figure that is only a number', () => {
    render(<StatStrip stats={[{ label: 'Items', value: '15' }]} />);

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('draws recent readings in place of a meter where there are some', () => {
    render(
      <StatStrip stats={[{ label: 'CPU', value: '40%', fraction: 0.4, trend: [10, 40, 30] }]} />,
    );

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Recent CPU readings' })).toBeInTheDocument();
  });

  it('writes the unit beside the figure', () => {
    render(<StatStrip stats={[{ label: 'CPU', value: '40', unit: '%' }]} />);

    expect(screen.getByText('%')).toBeInTheDocument();
  });

  it('adds a note where a figure needs one', () => {
    render(
      <StatStrip
        stats={[
          {
            label: 'Items',
            value: '15',
            detail: 'across 2 libraries',
          },
        ]}
      />,
    );

    expect(screen.getByText('across 2 libraries')).toBeInTheDocument();
  });

  it('shows nothing at all before there is anything to show', () => {
    render(<StatStrip stats={[]} />);

    expect(screen.queryAllByRole('heading')).toHaveLength(0);
  });

  it('stretches a figure left over on a row of its own across the row', () => {
    const { container } = render(
      <StatStrip
        stats={['Processor', 'Memory', 'Graphics', 'Storage', 'Network'].map((label) => ({
          label,
          value: '1',
        }))}
      />,
    );
    const tiles = container.querySelectorAll('section.v-card');

    expect(container.firstElementChild).toHaveClass('lg:grid-cols-4', '2xl:grid-cols-5');
    expect(tiles[4]).toHaveClass('col-span-2', 'lg:col-span-4', '2xl:col-span-1');
    expect(tiles[3]).not.toHaveClass('col-span-2');
  });
});
