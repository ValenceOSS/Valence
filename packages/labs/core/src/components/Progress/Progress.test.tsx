import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Progress } from './Progress';

describe('Progress', () => {
  it('says how far along it is', () => {
    render(<Progress label="Scanning" value={30} />);
    expect(screen.getByRole('progressbar', { name: 'Scanning' })).toHaveAttribute(
      'aria-valuenow',
      '30',
    );
  });

  it('shows its label and value when asked', () => {
    render(<Progress label="Scanning" value={30} showLabel showValue />);
    expect(screen.getByText('Scanning')).toBeInTheDocument();
    expect(screen.getByText(/30/u)).toBeInTheDocument();
  });

  it('runs without an end when it cannot say', () => {
    render(<Progress label="Scanning" value={null} />);
    expect(screen.getByRole('progressbar', { name: 'Scanning' })).not.toHaveAttribute(
      'aria-valuenow',
    );
  });
  it('takes every tone and shape, thin or full, with a line of detail', () => {
    for (const tone of [
      'primary',
      'quiet',
      'success',
      'warning',
      'error',
      'info',
      'pending',
    ] as const)
      for (const shape of ['bar', 'wave'] as const) {
        const { unmount } = render(
          <Progress
            label="Scan"
            value={150}
            max={100}
            tone={tone}
            shape={shape}
            thin
            full
            showLabel
            showValue
            detail="Films"
          />,
        );
        expect(screen.getByText('Films')).toBeInTheDocument();
        unmount();
      }
    render(<Progress label="Scan" value={null} shape="wave" showValue />);
    expect(screen.getByRole('progressbar', { name: 'Scan' })).toBeInTheDocument();
  });
});
