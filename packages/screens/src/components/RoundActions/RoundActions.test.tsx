import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Share } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import { RoundActions } from './RoundActions';
import type { RoundAction } from './RoundActions.types';

const actionsOf = (count: number, onChoose = vi.fn()): RoundAction[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `action-${String(at)}`,
    label: `Action ${String(at)}`,
    icon: Share,
    onChoose,
  }));

describe('RoundActions', () => {
  it('does what was chosen', async () => {
    const onChoose = vi.fn();

    render(<RoundActions label="More to do" actions={actionsOf(2, onChoose)} />);
    await userEvent.click(screen.getByRole('button', { name: 'Action 1' }));

    expect(onChoose).toHaveBeenCalledOnce();
  });

  it('folds the rest into a menu where there are more than fit', () => {
    render(<RoundActions label="More to do" actions={actionsOf(7)} />);

    expect(screen.getByRole('button', { name: 'Action 3' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Action 4' })).toBeNull();
    expect(screen.getByRole('button', { name: 'More to do' })).toBeTruthy();
  });

  it('names each button by its action, in a tooltip rather than a word beside it', () => {
    render(<RoundActions label="More to do" actions={actionsOf(2)} />);

    expect(screen.getByRole('button', { name: 'Action 0' })).toBeTruthy();
    expect(screen.queryByText('Action 0')).toBeNull();
  });

  it('spins an action that is busy', () => {
    render(
      <RoundActions
        label="More to do"
        actions={[
          { id: 'download', label: 'Preparing 40%', icon: Share, isBusy: true, onChoose: vi.fn() },
        ]}
      />,
    );

    expect(screen.getByRole('button', { name: 'Preparing 40%' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RoundActions.displayName).toBe('RoundActions');
  });
});
