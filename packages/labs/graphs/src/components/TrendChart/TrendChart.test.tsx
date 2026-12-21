import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrendChart } from './TrendChart';

describe('TrendChart', () => {
  it('is a picture named by what it shows', () => {
    render(<TrendChart label="Bandwidth" values={[1, 4, null, 3]} ceiling={10} />);
    expect(screen.getByRole('img', { name: 'Bandwidth' })).toBeInTheDocument();
  });

  it('says what to when there is nothing to draw', () => {
    render(<TrendChart label="Bandwidth" values={[]} ceiling={10} empty="No readings yet" />);
    expect(screen.getByText('No readings yet')).toBeInTheDocument();
  });
  it('marks every line at the reading under the pointer and tells about it', () => {
    const { container } = render(
      <TrendChart
        label="Bandwidth"
        values={[1, 4, 6, 3]}
        lines={[
          { values: [2, 2, null, 2], colour: 'var(--color-muted)' },
          { values: [1], colour: 'var(--color-muted)' },
        ]}
        ceiling={10}
        gridLines={[5, 10]}
        tickOf={(v) => `${v} Mb/s`}
        tipOf={(at) => `Reading ${at}`}
      />,
    );
    expect(screen.getByText('5 Mb/s')).toBeInTheDocument();
    const pad = container.querySelector('rect[fill="transparent"]')!;
    fireEvent.pointerMove(pad, { clientX: 0 });
    expect(screen.getByText('Reading 2')).toBeInTheDocument();
    expect(container.querySelectorAll('circle')).toHaveLength(1);
    fireEvent.pointerLeave(pad);
    expect(screen.queryByText('Reading 2')).not.toBeInTheDocument();
  });

  it('draws its scale with plain numbers when not told how', () => {
    const { container } = render(
      <TrendChart label="Bandwidth" values={[1, 4]} ceiling={10} gridLines={[5]} />,
    );
    expect(screen.getByText('5')).toBeInTheDocument();
    fireEvent.pointerMove(container.querySelector('rect[fill="transparent"]')!, { clientX: 0 });
  });
});
