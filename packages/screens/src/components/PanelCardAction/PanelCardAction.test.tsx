import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plus as PlusIcon } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import { PanelCardAction } from './PanelCardAction';

describe('PanelCardAction', () => {
  it('says what it does and calls back when pressed', async () => {
    const onClick = vi.fn();

    render(
      <PanelCardAction icon={PlusIcon} onClick={onClick}>
        Add user
      </PanelCardAction>,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'Add user' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is a small secondary button with its icon beside the words', () => {
    render(
      <PanelCardAction icon={PlusIcon} onClick={vi.fn()}>
        Add user
      </PanelCardAction>,
    );

    const button = screen.getByRole('button');

    expect(button).toHaveAttribute('data-variant', 'secondary');
    expect(button).toHaveAttribute('data-size', 'xs');
    expect(button.querySelector('svg')).not.toBeNull();
  });

  it('cannot be pressed while its work is under way', () => {
    render(
      <PanelCardAction icon={PlusIcon} isLoading onClick={vi.fn()}>
        Add user
      </PanelCardAction>,
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('cannot be pressed when disabled', () => {
    render(
      <PanelCardAction icon={PlusIcon} isDisabled onClick={vi.fn()}>
        Add user
      </PanelCardAction>,
    );

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PanelCardAction.displayName).toBe('PanelCardAction');
  });
});
