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
});
