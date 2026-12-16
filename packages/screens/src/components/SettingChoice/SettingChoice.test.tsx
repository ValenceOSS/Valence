import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SettingChoice } from './SettingChoice';

const OPTIONS = [
  { id: 'one', label: 'One at a time' },
  { id: 'two', label: 'Two at a time' },
];

describe('SettingChoice', () => {
  it('shows what is chosen, and says what is chosen next', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <SettingChoice
        label="Files at once"
        options={OPTIONS}
        selectedId="one"
        onSelect={onSelect}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Files at once' });

    expect(trigger).toHaveTextContent('One at a time');

    await user.click(trigger);
    await user.click(await screen.findByRole('menuitemradio', { name: 'Two at a time' }));

    expect(onSelect).toHaveBeenCalledWith('two');
  });

  it('fills the width it is given where asked, and keeps to a short answer’s width otherwise', () => {
    const { container, rerender } = render(
      <SettingChoice label="Files at once" options={OPTIONS} selectedId="2" onSelect={vi.fn()} />,
    );

    expect(container.firstElementChild).toHaveClass('w-56');

    rerender(
      <SettingChoice
        label="Files at once"
        options={OPTIONS}
        selectedId="2"
        onSelect={vi.fn()}
        isFull
      />,
    );

    expect(container.firstElementChild).toHaveClass('w-full');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SettingChoice.displayName).toBe('SettingChoice');
  });
});
