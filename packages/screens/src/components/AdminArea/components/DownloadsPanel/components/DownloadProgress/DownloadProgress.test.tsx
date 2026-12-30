import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DownloadProgress } from './DownloadProgress';

describe('DownloadProgress', () => {
  it('says how far a download has got, and how much has arrived', () => {
    render(
      <DownloadProgress title="Dune" progress={0.42}>
        1.2 GB of 4 GB
      </DownloadProgress>,
    );

    expect(screen.getByText('42%')).toBeInTheDocument();
    expect(screen.getByText('1.2 GB of 4 GB')).toBeInTheDocument();
  });

  it('leaves out the line beneath where there is nothing to say', () => {
    const { container } = render(<DownloadProgress title="Dune" progress={0.5} />);

    expect(container.querySelectorAll('.text-muted')).toHaveLength(0);
  });

  it('colours its bar the way the download is doing', () => {
    render(<DownloadProgress title="Dune" progress={0.2} tone="error" />);

    expect(screen.getByRole('progressbar').closest('[data-tone]')).toHaveAttribute(
      'data-tone',
      'error',
    );
    expect(screen.getByText('20%')).toHaveClass('text-muted');
  });

  it('slides its bar and gives no share while it does not know how large it is', () => {
    render(<DownloadProgress title="Dune" progress={0} isMeasuring />);

    expect(screen.queryByText('0%')).not.toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
  });

  it('gives the share alone where it is told to draw no bar', () => {
    render(<DownloadProgress title="Dune" progress={0.3} hasBar={false} />);

    expect(screen.getByText('30%')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadProgress.displayName).toBe('DownloadProgress');
  });
});
