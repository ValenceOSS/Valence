import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CrashBoundary } from './CrashBoundary';

const state = { breaks: true };

const Fragile = () => {
  if (state.breaks) {
    throw new Error('Cannot read properties of undefined');
  }

  return <p>Drawn again</p>;
};

beforeEach(() => {
  state.breaks = true;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CrashBoundary', () => {
  it('draws what it holds while nothing goes wrong', () => {
    state.breaks = false;

    render(
      <CrashBoundary size="section">
        <Fragile />
      </CrashBoundary>,
    );

    expect(screen.getByText('Drawn again')).toBeInTheDocument();
  });

  it('says the part stopped working in its place and keeps the rest', () => {
    render(
      <>
        <p>Still here</p>
        <CrashBoundary size="section">
          <Fragile />
        </CrashBoundary>
      </>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Still here')).toBeInTheDocument();
  });

  it('draws it again when asked to try again', async () => {
    render(
      <CrashBoundary size="section">
        <Fragile />
      </CrashBoundary>,
    );

    state.breaks = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('Drawn again')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CrashBoundary.displayName).toBe('CrashBoundary');
  });
});
