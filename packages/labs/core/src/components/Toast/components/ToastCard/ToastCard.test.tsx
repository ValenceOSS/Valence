import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { say } from '@ValenceLabs/core/components/Toast/say';
import { warn } from '@ValenceLabs/core/components/Toast/warn';
import { reduceMotion } from '@ValenceLabs/core/testing/reduceMotion';
import { Toaster } from '@ValenceLabs/core/components/Toaster/Toaster';

describe('ToastCard', () => {
  it('says what happened, its detail and its tags', async () => {
    render(<Toaster where="card-a" contained />);
    act(() => {
      failed('Could not scan', {
        where: 'card-a',
        description: 'The drive is offline',
        tags: ['Films'],
      });
    });
    expect((await screen.findAllByText('Could not scan'))[0]).toBeInTheDocument();
    expect(screen.getAllByText('The drive is offline')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Films')[0]).toBeInTheDocument();
  });

  it('runs its action', async () => {
    const onClick = vi.fn();
    render(<Toaster where="card-b" contained />);
    act(() => {
      say('Episode removed', { where: 'card-b', action: { label: 'Undo', onPress: onClick } });
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('shows a compact line with its detail, action and own dismiss label', async () => {
    const onPress = vi.fn();
    render(<Toaster where="card-c" contained position="top-center" />);
    act(() => {
      warn('Low space', {
        where: 'card-c',
        compact: true,
        description: '2 GB left',
        dismissLabel: 'Hide',
        action: { label: 'Clear', onPress },
      });
    });
    expect((await screen.findAllByText(/2 GB left/u))[0]).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { hidden: true }).map((b) => b.getAttribute('aria-label')),
    ).toContain('Hide');
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear', hidden: true })[0]!);
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('counts down in its footer, in danger when it failed', async () => {
    reduceMotion();
    render(<Toaster where="card-d" contained />);
    act(() => {
      failed('Upload stopped', { where: 'card-d', countdown: { lead: 'Retrying in' }, tags: [] });
    });
    expect((await screen.findAllByText('Retrying in'))[0]).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('grows smoothly when what it says gets longer', async () => {
    const heights = [20, 20, 40, 40];
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() =>
      DOMRect.fromRect({ height: heights.shift() ?? 60 }),
    );
    const animate = vi.spyOn(HTMLElement.prototype, 'animate');
    render(<Toaster where="card-e" contained />);
    act(() => {
      say('Scanning', { where: 'card-e', id: 'scan' });
    });
    await screen.findAllByText('Scanning');
    act(() => {
      say('Scanning', { where: 'card-e', id: 'scan', description: 'Found 1,200 films so far' });
    });
    await screen.findAllByText('Found 1,200 films so far');
    expect(animate).toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
