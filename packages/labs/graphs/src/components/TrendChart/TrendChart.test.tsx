import { render, screen } from '@testing-library/react';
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
});
