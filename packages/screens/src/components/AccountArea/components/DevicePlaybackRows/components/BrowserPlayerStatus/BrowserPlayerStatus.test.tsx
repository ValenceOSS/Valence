import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrowserPlayerStatus } from './BrowserPlayerStatus';

describe('BrowserPlayerStatus', () => {
  it('says it is checking while the browser is asked', () => {
    render(<BrowserPlayerStatus player={{ state: 'checking' }} />);

    expect(screen.getByText('Checking this browser')).toBeInTheDocument();
  });

  it('says it is supported here, and nothing more', () => {
    const { container } = render(<BrowserPlayerStatus player={{ state: 'ready' }} />);

    expect(container).toHaveTextContent(/^Supported in this browser$/u);
  });

  it('says it is partly supported here, and why not more', () => {
    render(<BrowserPlayerStatus player={{ state: 'partial', gap: 'gpu' }} />);

    expect(screen.getByText('Partly supported in this browser')).toBeInTheDocument();
    expect(
      screen.getByText('It needs WebGPU, which is turned off or missing.'),
    ).toBeInTheDocument();
  });

  it('says it is not supported here, and why', () => {
    render(<BrowserPlayerStatus player={{ state: 'missing', gap: 'address' }} />);

    expect(screen.getByText('Not supported in this browser')).toBeInTheDocument();
    expect(
      screen.getByText('It needs a secure address, one that starts with https.'),
    ).toBeInTheDocument();
  });

  it('names itself for React DevTools', () => {
    expect(BrowserPlayerStatus.displayName).toBe('BrowserPlayerStatus');
  });
});
