import { render, screen } from '@testing-library/react';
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
});
