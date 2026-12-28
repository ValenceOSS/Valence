import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CrashBoundary } from './CrashBoundary';

const Fragile = ({ breaks }: { breaks: boolean }) => {
  if (breaks) {
    throw new Error('Cannot read properties of undefined');
  }

  return <p>Drawn</p>;
};

const withClient = (ui: ReactNode) => (
  <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
);

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CrashBoundary', () => {
  it('draws the app while nothing goes wrong', async () => {
    render(
      withClient(
        <CrashBoundary>
          <Fragile breaks={false} />
        </CrashBoundary>,
      ),
    );

    expect(await screen.findByText('Drawn')).toBeInTheDocument();
  });

  it('says on the splash screen that it stopped working, rather than a blank window', async () => {
    render(
      withClient(
        <CrashBoundary>
          <Fragile breaks />
        </CrashBoundary>,
      ),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('This page stopped working');
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CrashBoundary.displayName).toBe('CrashBoundary');
  });
});
