import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ArrowDownWideNarrow as SortIcon } from '@keyline-icons/react';
import { MusicMenuButton } from './MusicMenuButton';

const ORDERS = [
  { id: 'recent', label: 'Recently added' },
  { id: 'title', label: 'A–Z' },
];

describe('MusicMenuButton', () => {
  it('says what is picked and picks another from its menu', async () => {
    const onChange = vi.fn();
    render(
      <MusicMenuButton
        label="Sort the albums"
        icon={SortIcon}
        shows="Recently added"
        choices={[{ label: 'Order', value: 'recent', options: ORDERS, onChange }]}
      />,
    );

    const button = screen.getByRole('button', { name: 'Sort the albums' });

    expect(button).toHaveTextContent('Recently added');

    await userEvent.click(button);
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'A–Z' }));

    expect(onChange).toHaveBeenCalledWith('title');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicMenuButton.displayName).toBe('MusicMenuButton');
  });
});
