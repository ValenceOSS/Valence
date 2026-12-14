import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HistoryRow } from './HistoryRow';

const ROW = {
  name: 'Severance',
  under: 'Pilot',
  said: 'Yesterday · 42 min watched',
  isFinished: false,
  artwork: null,
};

const CARRY_ON = { label: 'Resume from 22:00', fraction: 0.4, onPlay: vi.fn() };

describe('HistoryRow', () => {
  it('names it, with the episode under it, when, and how far through it is', () => {
    render(<HistoryRow {...ROW} carryOn={CARRY_ON} onForget={vi.fn()} />);

    expect(screen.getByText('Severance')).toBeInTheDocument();
    expect(screen.getByText('Pilot')).toBeInTheDocument();
    expect(screen.getByText('Yesterday · 42 min watched')).toBeInTheDocument();
  });

  it('offers no Start again for something not left part way', () => {
    render(<HistoryRow {...ROW} carryOn={{ ...CARRY_ON, fraction: null }} onForget={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Start again' })).toBeNull();
  });

  it('draws Play as large as Resume, so the rows line up', () => {
    render(
      <>
        <HistoryRow {...ROW} carryOn={{ ...CARRY_ON, label: 'Play' }} onForget={vi.fn()} />
        <HistoryRow {...ROW} carryOn={{ ...CARRY_ON, onStartAgain: vi.fn() }} onForget={vi.fn()} />
      </>,
    );

    expect(screen.getByRole('button', { name: /^Play/u })).toHaveClass('h-10');
    expect(screen.getByRole('button', { name: /Resume from 22:00/u })).toHaveClass('h-10');
  });

  it('holds Play and Resume to the same width, whatever they say', () => {
    render(
      <>
        <HistoryRow {...ROW} carryOn={{ ...CARRY_ON, label: 'Play' }} onForget={vi.fn()} />
        <HistoryRow {...ROW} carryOn={{ ...CARRY_ON, onStartAgain: vi.fn() }} onForget={vi.fn()} />
      </>,
    );

    const [play, resume] = screen.getAllByRole('listitem');

    expect(play?.querySelector('.\\@\\[46rem\\]\\:w-\\[20rem\\]')).not.toBeNull();
    expect(resume?.querySelector('.\\@\\[46rem\\]\\:w-\\[20rem\\]')).not.toBeNull();
  });

  it('carries on with it, starts it again, or removes it', async () => {
    const onAction = vi.fn();
    const onStartAgain = vi.fn();
    const onForget = vi.fn();

    render(
      <HistoryRow
        {...ROW}
        carryOn={{ ...CARRY_ON, onPlay: onAction, onStartAgain }}
        onForget={onForget}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Resume from 22:00/u }));
    await userEvent.click(screen.getByRole('button', { name: 'Start again' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Severance' }));

    expect(onAction).toHaveBeenCalled();
    expect(onStartAgain).toHaveBeenCalled();
    expect(onForget).toHaveBeenCalled();
  });

  it('says it is finished on a badge of its own', () => {
    render(<HistoryRow {...ROW} isFinished carryOn={null} onForget={vi.fn()} />);

    expect(screen.getByText('Finished')).toBeInTheDocument();
    expect(screen.getByText('Yesterday · 42 min watched')).not.toHaveTextContent('Finished');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HistoryRow.displayName).toBe('HistoryRow');
  });
});
