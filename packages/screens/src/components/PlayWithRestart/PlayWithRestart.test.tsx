import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PlayWithRestart } from './PlayWithRestart';

describe('PlayWithRestart', () => {
  it('starts it again from the beginning', async () => {
    const onStartAgain = vi.fn();

    render(
      <PlayWithRestart onStartAgain={onStartAgain}>
        <span>Play</span>
      </PlayWithRestart>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Start again' }));

    expect(onStartAgain).toHaveBeenCalledOnce();
  });

  it('draws the play button alone where there is nothing to carry on from', () => {
    render(
      <PlayWithRestart>
        <span>Play</span>
      </PlayWithRestart>,
    );

    expect(screen.getByText('Play')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start again' })).toBeNull();
  });

  it('shuffles the episodes from a segment of its own', async () => {
    const onShuffle = vi.fn();

    render(
      <PlayWithRestart onShuffle={onShuffle}>
        <span>Play</span>
      </PlayWithRestart>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle episodes' }));

    expect(onShuffle).toHaveBeenCalledOnce();
  });

  it('splits three ways, rounding only the last segment at the end', () => {
    render(
      <PlayWithRestart onStartAgain={vi.fn()} onShuffle={vi.fn()}>
        <span>Resume</span>
      </PlayWithRestart>,
    );

    const restart = screen.getByRole('button', { name: 'Start again' });
    const shuffle = screen.getByRole('button', { name: 'Shuffle episodes' });

    expect(
      restart.compareDocumentPosition(shuffle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(restart.className).toContain('rounded-e-[4px]');
    expect(shuffle.className).toContain('rounded-e-[0.875rem]');
  });

  it('joins its rounded glass segments to the play button of a title page by a hairline', () => {
    render(
      <PlayWithRestart size="pill" onStartAgain={vi.fn()} onShuffle={vi.fn()}>
        <span>Resume</span>
      </PlayWithRestart>,
    );

    expect(screen.getByRole('button', { name: 'Start again' })).toHaveAttribute(
      'data-variant',
      'glass',
    );
    expect(screen.getByRole('button', { name: 'Shuffle episodes' }).className).not.toContain(
      'rounded-e-[4px]',
    );
  });

  it('leaves a title page play button fully rounded when nothing is joined to it', () => {
    render(
      <PlayWithRestart size="pill">
        <span>Play</span>
      </PlayWithRestart>,
    );

    expect(screen.getByText('Play').parentElement?.className).not.toContain('rounded-e-[8px]');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PlayWithRestart.displayName).toBe('PlayWithRestart');
  });

  it('joins anything more on at the end, shaped to close the control', () => {
    render(
      <PlayWithRestart
        onStartAgain={vi.fn()}
        size="md"
        more={(shape) => (
          <button type="button" className={shape}>
            More
          </button>
        )}
      >
        <span>Play</span>
      </PlayWithRestart>,
    );

    expect(screen.getByRole('button', { name: 'More' })).toHaveClass(
      '[&&]:rounded-s-[4px]',
      'rounded-e-[0.75rem]',
    );
    expect(screen.getByRole('button', { name: 'Start again' })).toHaveClass('rounded-e-[4px]');
  });
});
