import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SplitButton } from './SplitButton';

const EDITIONS = [
  { id: 'bluray', label: 'Bluray-1080p' },
  { id: 'cut', label: 'Extended Cut' },
];

describe('SplitButton', () => {
  it('does its main action from the main part', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    render(
      <SplitButton
        onClick={onClick}
        choiceLabel="Which edition to play"
        choiceName="Editions"
        options={EDITIONS}
        selectedId="bluray"
        onSelect={vi.fn()}
      >
        Play
      </SplitButton>,
    );

    await user.click(screen.getByRole('button', { name: 'Play' }));

    expect(onClick).toHaveBeenCalled();
  });

  it('chooses from the arrow without doing the action, and ticks what is chosen', async () => {
    const onClick = vi.fn();
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <SplitButton
        onClick={onClick}
        choiceLabel="Which edition to play"
        choiceName="Editions"
        options={EDITIONS}
        selectedId="bluray"
        onSelect={onSelect}
      >
        Play
      </SplitButton>,
    );

    await user.click(screen.getByRole('button', { name: 'Which edition to play' }));

    expect(await screen.findByRole('menuitemradio', { name: 'Bluray-1080p' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await user.click(screen.getByRole('menuitemradio', { name: 'Extended Cut' }));

    expect(onSelect).toHaveBeenCalledWith('cut');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('stands as tall as a title’s Play button, its arrow too, at the play size', () => {
    render(
      <SplitButton
        size="play"
        onClick={vi.fn()}
        choiceLabel="Which edition to play"
        choiceName="Editions"
        options={EDITIONS}
        selectedId="bluray"
        onSelect={vi.fn()}
      >
        Resume
      </SplitButton>,
    );

    expect(screen.getByRole('button', { name: 'Resume' })).toHaveClass('h-[3.25rem]');
    expect(screen.getByRole('button', { name: 'Which edition to play' })).toHaveClass(
      'size-[3.25rem]',
    );
  });

  it('does a second action from its end where it has one instead of a choice', async () => {
    const onClick = vi.fn();
    const onShuffle = vi.fn();
    const user = userEvent.setup();

    render(
      <SplitButton onClick={onClick} then={{ label: 'Shuffle', icon: null, onClick: onShuffle }}>
        Play
      </SplitButton>,
    );

    await user.click(screen.getByRole('button', { name: 'Shuffle' }));

    expect(onShuffle).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('gives its end a quieter tone of its own where asked, without the hairline', () => {
    render(
      <SplitButton
        onClick={vi.fn()}
        endTone="secondary"
        then={{ label: 'Shuffle', icon: null, onClick: vi.fn() }}
      >
        Play
      </SplitButton>,
    );

    expect(screen.getByRole('button', { name: 'Shuffle' })).toHaveClass('before:hidden');
    expect(screen.getByRole('button', { name: 'Shuffle' })).not.toHaveClass('text-on-white');
  });

  it('can be pressed in neither part while it is disabled', () => {
    render(
      <SplitButton
        onClick={vi.fn()}
        isDisabled
        then={{ label: 'Shuffle', icon: null, onClick: vi.fn() }}
      >
        Play
      </SplitButton>,
    );

    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeDisabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SplitButton.displayName).toBe('SplitButton');
  });
});
