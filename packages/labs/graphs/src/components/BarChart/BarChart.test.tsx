import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarChart } from './BarChart';

const data = [
  { label: 'Mon', value: 3 },
  { label: 'Tue', value: 7 },
  { label: 'Wed', value: 5 },
];

describe('BarChart', () => {
  it('is a picture named by what it shows', () => {
    render(<BarChart label="Plays this week" data={data} />);
    expect(screen.getByRole('img', { name: 'Plays this week' })).toBeInTheDocument();
  });
  it('lights the bar under the pointer and tells its value', () => {
    const { container } = render(
      <BarChart label="Plays this week" data={data} format={(n) => `${n} plays`} />,
    );
    const bars = container.querySelectorAll('rect[data-on], .visx-bar');
    const tue = bars[1]!;
    fireEvent.pointerEnter(tue);
    expect(tue).toHaveAttribute('data-on');
    expect(screen.getByText('7 plays')).toBeInTheDocument();
    fireEvent.pointerLeave(tue);
    expect(tue).not.toHaveAttribute('data-on');
  });
});
