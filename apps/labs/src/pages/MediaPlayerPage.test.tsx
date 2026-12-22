import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MediaPlayerPage } from './MediaPlayerPage';

beforeEach(() => {
  Object.defineProperty(HTMLMediaElement.prototype, 'textTracks', {
    configurable: true,
    value: Object.assign([], { addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MediaPlayerPage', () => {
  it('draws its sections', () => {
    render(<MediaPlayerPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });

  it('records the live channel and stops again', () => {
    render(<MediaPlayerPage />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Record' })[0] ?? document.body);
    expect(screen.getAllByRole('button', { name: 'Stop recording' }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Stop recording' })[0] ?? document.body);
    expect(screen.getAllByRole('button', { name: 'Record' }).length).toBeGreaterThan(0);
  });
});
