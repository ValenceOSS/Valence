import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  it('is a progress bar to anything reading the page', () => {
    render(<ProgressBar label="Scanning Films" value={40} />);

    expect(screen.getByRole('progressbar', { name: 'Scanning Films' })).toBeInTheDocument();
  });

  it('says how far along it is', () => {
    render(<ProgressBar label="Scanning Films" value={40} />);

    expect(screen.getByRole('progressbar', { name: 'Scanning Films' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
  });

  it('counts against what finishing means, not against a hundred', () => {
    render(<ProgressBar label="Scanning Films" value={3} max={12} />);

    const bar = screen.getByRole('progressbar', { name: 'Scanning Films' });

    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveAttribute('aria-valuemax', '12');
  });

  it('claims no progress at all when nothing has been counted yet', () => {
    render(<ProgressBar label="Scanning Films" value={null} />);

    expect(screen.getByRole('progressbar', { name: 'Scanning Films' })).not.toHaveAttribute(
      'aria-valuenow',
    );
  });

  it('slides a short length along the track rather than filling while it does not know', () => {
    const { container } = render(<ProgressBar label="Scanning Films" value={null} />);
    const track = container.querySelector('[data-slot="progress"]');

    expect(track?.firstElementChild).toHaveClass('w-2/5');
    expect(track?.firstElementChild).not.toHaveStyle({ width: '0%' });
  });

  it('shows the stage before the bar', () => {
    render(
      <ProgressBar label="Scanning Films" value={40}>
        <span>Probing</span>
      </ProgressBar>,
    );

    expect(screen.getByText('Probing')).toBeInTheDocument();
  });

  it('shows the count after it, which a bar alone cannot give', () => {
    render(<ProgressBar label="Scanning Films" value={3} max={12} readout={<span>3/12</span>} />);

    expect(screen.getByText('3/12')).toBeInTheDocument();
  });

  it('has a short bar of its own unless it is told to fill the room it has', () => {
    const { rerender } = render(<ProgressBar label="Scanning Films" value={3} max={12} />);

    expect(screen.getByRole('progressbar')).toHaveClass('w-20');

    rerender(<ProgressBar isFull label="Scanning Films" value={3} max={12} />);

    expect(screen.getByRole('progressbar')).toHaveClass('w-full');
    expect(screen.getByRole('progressbar')).not.toHaveClass('w-20');
  });

  it('draws a thinner bar where it is told to, for a small space', () => {
    const { rerender } = render(<ProgressBar label="Updating" value={50} />);

    expect(screen.getByRole('progressbar')).toHaveClass('h-1.5');

    rerender(<ProgressBar label="Updating" value={50} isThin />);

    expect(screen.getByRole('progressbar')).toHaveClass('h-1');
    expect(screen.getByRole('progressbar')).not.toHaveClass('h-1.5');
  });

  it('fills in the colour it is given, and the primary colour otherwise', () => {
    const { rerender } = render(<ProgressBar label="Updating" value={50} />);

    expect(screen.getByRole('progressbar').firstElementChild).toHaveClass('bg-primary');

    rerender(<ProgressBar label="Updating" value={50} tone="danger" />);

    expect(screen.getByRole('progressbar').firstElementChild).toHaveClass('bg-danger');
    expect(screen.getByRole('progressbar').firstElementChild).not.toHaveClass('bg-primary');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProgressBar.displayName).toBe('ProgressBar');
  });
});
