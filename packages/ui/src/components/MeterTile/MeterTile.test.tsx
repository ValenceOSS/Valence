import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MeterTile } from './MeterTile';

describe('MeterTile', () => {
  it('names the figure and gives it', () => {
    render(<MeterTile label="Memory" value="38 GB" fraction={0.8} />);

    expect(screen.getByRole('heading', { name: 'Memory' })).toBeInTheDocument();
    expect(screen.getByText('38 GB')).toBeInTheDocument();
  });

  it('gives a line qualifying the figure where there is one', () => {
    render(<MeterTile label="Storage" value="1.2 TB" detail="of 4 TB" />);

    expect(screen.getByText('of 4 TB')).toBeInTheDocument();
  });

  it('draws no meter without a fraction', () => {
    const { container } = render(<MeterTile label="Graphics" value="—" />);

    expect(container.querySelector('span[aria-hidden].flex')).toBeNull();
  });

  it('draws a history in place of the ticks where it is given one', () => {
    const { container } = render(
      <MeterTile
        label="Processor"
        value="12%"
        fraction={0.12}
        history={<span data-testid="history">line</span>}
      />,
    );

    expect(screen.getByTestId('history')).toBeInTheDocument();
    expect(container.querySelector('span[aria-hidden].flex.items-stretch')).toBeNull();
  });

  it('keeps the history the same width whatever the figure, so it does not move as it changes', () => {
    render(
      <MeterTile
        label="Network"
        value="1 KB/s"
        history={<span data-testid="history">line</span>}
      />,
    );

    expect(screen.getByTestId('history').parentElement).toHaveClass('w-20', 'shrink-0');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MeterTile.displayName).toBe('MeterTile');
  });
});
