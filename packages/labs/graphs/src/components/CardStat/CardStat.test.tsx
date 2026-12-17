import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CardStat } from './CardStat';

describe('CardStat', () => {
  it('shows a figure, a line more and its recent trend', () => {
    render(
      <CardStat
        value="1,204"
        detail="plays this month"
        trend={[1, 2, 3]}
        trendLabel="Plays by week"
      />,
    );
    expect(screen.getByText('1,204')).toBeInTheDocument();
    expect(screen.getByText('plays this month')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Plays by week' })).toBeInTheDocument();
  });

  it('draws no trend without one', () => {
    render(<CardStat value="12" />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
