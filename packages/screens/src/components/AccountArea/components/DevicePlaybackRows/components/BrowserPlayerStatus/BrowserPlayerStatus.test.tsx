import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrowserPlayerStatus } from './BrowserPlayerStatus';

describe('BrowserPlayerStatus', () => {
  it('says it is checking while the browser is asked', () => {
    render(<BrowserPlayerStatus player={{ state: 'checking' }} />);

    expect(screen.getByText('Checking this browser')).toBeInTheDocument();
  });

  it('says it is supported here, beside a green dot', () => {
    const { container } = render(<BrowserPlayerStatus player={{ state: 'ready' }} />);

    expect(screen.getByText('Supported in this browser')).toBeInTheDocument();
    expect(container.querySelector('.bg-success')).not.toBeNull();
  });

  it('says it is partly supported here, and why not more, beside an amber dot', () => {
    const { container } = render(<BrowserPlayerStatus player={{ state: 'partial', gap: 'gpu' }} />);

    expect(
      screen.getByText(
        'Partly supported in this browser. It needs WebGPU, which is turned off or missing.',
      ),
    ).toBeInTheDocument();
    expect(container.querySelector('.bg-warning')).not.toBeNull();
  });

  it('says it is not supported here, and why', () => {
    const { container } = render(<BrowserPlayerStatus player={{ state: 'missing', gap: 'gpu' }} />);

    expect(
      screen.getByText(
        'Not supported in this browser. It needs WebGPU, which is turned off or missing.',
      ),
    ).toBeInTheDocument();
    expect(container.querySelector('.bg-success')).toBeNull();
  });

  it('names itself for React DevTools', () => {
    expect(BrowserPlayerStatus.displayName).toBe('BrowserPlayerStatus');
  });
});
