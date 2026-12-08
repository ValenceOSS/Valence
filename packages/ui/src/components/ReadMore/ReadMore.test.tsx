import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReadMore } from './ReadMore';

/**
 * Has every paragraph run taller than the lines it is cut to, as a long passage does.
 */
const overflowing = () => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(120);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ReadMore', () => {
  it('cuts the passage to the lines asked for', () => {
    render(<ReadMore lines={5}>A long passage.</ReadMore>);

    expect(screen.getByText('A long passage.')).toHaveClass('line-clamp-5');
  });

  it('offers nothing more where the passage already fits', () => {
    render(<ReadMore>A short passage.</ReadMore>);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the rest of a passage that does not fit, and cuts it again', async () => {
    overflowing();
    const user = userEvent.setup();

    render(<ReadMore lines={5}>A long passage.</ReadMore>);
    await user.click(screen.getByRole('button', { name: 'Read more' }));

    expect(screen.getByText('A long passage.')).not.toHaveClass('line-clamp-5');

    await user.click(screen.getByRole('button', { name: 'Read less' }));

    expect(screen.getByText('A long passage.')).toHaveClass('line-clamp-5');
  });

  it('keeps its control, and the focus on it, through a resize while the whole passage shows', async () => {
    const watching = new Set<Watcher>();

    class Watcher {
      told: ResizeObserverCallback;

      constructor(told: ResizeObserverCallback) {
        this.told = told;
      }

      observe() {
        watching.add(this);
      }

      unobserve() {
        watching.delete(this);
      }

      disconnect() {
        watching.delete(this);
      }
    }

    vi.stubGlobal('ResizeObserver', Watcher);
    overflowing();
    const user = userEvent.setup();

    render(<ReadMore lines={5}>A long passage.</ReadMore>);
    await user.click(screen.getByRole('button', { name: 'Read more' }));
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(120);
    act(() => {
      for (const watcher of watching) {
        watcher.told([], new ResizeObserver(() => undefined));
      }
    });
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(400);
    await user.click(screen.getByRole('button', { name: 'Read less' }));

    expect(screen.getByRole('button', { name: 'Read more' })).toHaveFocus();
    vi.unstubAllGlobals();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ReadMore.displayName).toBe('ReadMore');
  });
});
