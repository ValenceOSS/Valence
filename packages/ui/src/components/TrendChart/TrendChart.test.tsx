import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrendChart } from './TrendChart';

describe('TrendChart', () => {
  it('says nothing has been measured where there are no readings', () => {
    render(<TrendChart values={[]} ceiling={100} label="Processor" />);

    expect(screen.getByText('Nothing measured yet.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('names what it measures for anybody who cannot see it', () => {
    render(<TrendChart values={[10, 20, 30]} ceiling={100} label="Processor" />);

    expect(screen.getByRole('img', { name: 'Processor' })).toBeInTheDocument();
  });

  it('gives a caption beneath where there is one', () => {
    render(
      <TrendChart values={[10, 20]} ceiling={100} label="Processor" caption="Last eight days" />,
    );

    expect(screen.getByText('Last eight days')).toBeInTheDocument();
  });

  it('stands a set height unless asked to be tall', () => {
    const { rerender } = render(<TrendChart values={[1, 2]} ceiling={10} label="Load" />);

    expect(screen.getByRole('img')).toHaveClass('h-24');

    rerender(<TrendChart values={[1, 2]} ceiling={10} label="Load" isTall />);

    expect(screen.getByRole('img')).toHaveClass('h-44');
  });

  it('fills the height it is given when compact, for a line beside a figure', () => {
    render(<TrendChart values={[1, 2]} ceiling={10} label="Load" isCompact />);

    expect(screen.getByRole('img')).toHaveClass('h-full');
    expect(screen.getByRole('img').closest('figure')).toHaveClass('h-full');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TrendChart.displayName).toBe('TrendChart');
  });
});
