import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { say } from '@ValenceLabs/core/components/Toast/say';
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
});
