import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChoiceTile } from './ChoiceTile';

describe('ChoiceTile', () => {
  it('is pressed by its name, showing what is chosen inside it', async () => {
    const onClick = vi.fn();

    render(
      <ChoiceTile label="Change picture" onClick={onClick}>
        <span>Face</span>
      </ChoiceTile>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Change picture' }));

    expect(onClick).toHaveBeenCalled();
    expect(screen.getByText('Face')).toBeInTheDocument();
  });

  it('shows its name over a backdrop when asked', () => {
    render(
      <ChoiceTile
        label="Choose GIF"
        showsLabel
        onClick={vi.fn()}
        backdrop={<img alt="" src="a.gif" />}
      />,
    );

    expect(screen.getByText('Choose GIF')).toBeInTheDocument();
  });

  it('offers taking the choice away only when it can be', async () => {
    const onRemove = vi.fn();
    const { rerender } = render(<ChoiceTile label="Border" onClick={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();

    rerender(
      <ChoiceTile
        label="Border"
        onClick={vi.fn()}
        onRemove={onRemove}
        removeLabel="Remove border"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove border' }));

    expect(onRemove).toHaveBeenCalled();
  });
});
