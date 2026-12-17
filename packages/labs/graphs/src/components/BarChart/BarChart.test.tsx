import { render, screen } from '@testing-library/react';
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
});
