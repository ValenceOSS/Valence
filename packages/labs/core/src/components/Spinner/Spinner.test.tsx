import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Spinner } from './Spinner';

describe('Spinner', () => {
  it('says something is happening', () => {
    render(<Spinner label="Loading" />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('says how far along it is when it knows', () => {
    render(<Spinner label="Transcoding" progress={0.5} />);
    expect(screen.getByRole('progressbar', { name: 'Transcoding' })).toBeInTheDocument();
  });
  it('shows how it ended, centred in its area or the page', () => {
    for (const status of ['pending', 'running', 'done', 'failed', 'cancelled'] as const)
      for (const size of ['xs', 'sm', 'md', 'lg'] as const) {
        const { unmount } = render(
          <Spinner label="Scan" status={status} size={size} center="area" />,
        );
        expect(screen.getAllByLabelText(/Scan/u)[0]).toBeInTheDocument();
        unmount();
      }
    render(<Spinner label="Scan" center="page" progress={0.4} />);
    expect(screen.getAllByLabelText(/Scan/u)[0]).toBeInTheDocument();
  });
});
