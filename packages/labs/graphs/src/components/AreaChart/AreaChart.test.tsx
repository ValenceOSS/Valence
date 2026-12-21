import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AreaChart } from './AreaChart';

const data = [
  { label: 'Mon', value: 3 },
  { label: 'Tue', value: 7 },
  { label: 'Wed', value: 5 },
];

describe('AreaChart', () => {
  it('is a picture named by what it shows', () => {
    render(<AreaChart label="Plays this week" data={data} />);
    expect(screen.getByRole('img', { name: 'Plays this week' })).toBeInTheDocument();
  });
  it('tells the value under the pointer and lets go when it leaves', () => {
    const { container } = render(
      <AreaChart label="Plays this week" data={data} max={10} format={(n) => `${n} plays`} />,
    );
    const pad = container.querySelector('rect[fill="transparent"]')!;
    fireEvent.pointerMove(pad, { clientX: 1 });
    expect(screen.getByText('7 plays')).toBeInTheDocument();
    fireEvent.pointerLeave(pad);
    expect(screen.queryByText('7 plays')).not.toBeInTheDocument();
  });

  it('draws a single point', () => {
    const { container } = render(
      <AreaChart label="Plays today" data={[{ label: 'Mon', value: 2 }]} />,
    );
    fireEvent.pointerMove(container.querySelector('rect[fill="transparent"]')!, { clientX: 5 });
    expect(screen.getByRole('img', { name: 'Plays today' })).toBeInTheDocument();
  });
});
