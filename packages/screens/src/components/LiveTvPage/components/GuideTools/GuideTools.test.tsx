import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { GuideTools } from './GuideTools';

const Tools = ({ onShow = vi.fn() }: { onShow?: (showing: string) => void }) => {
  const [search, setSearch] = useState('');

  return (
    <GuideTools
      search={search}
      onSearch={setSearch}
      showing="all"
      onShow={onShow}
      groups={['News', 'Sport']}
    />
  );
};

describe('GuideTools', () => {
  it('opens a search over the ruler, and closes it when cleared or left empty', async () => {
    render(<Tools />);

    expect(screen.queryByRole('textbox', { name: 'Find a channel' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Find a channel' }));

    const field = screen.getByRole('textbox', { name: 'Find a channel' });

    expect(field).toHaveFocus();
    await userEvent.type(field, 'bbc');
    expect(screen.getByRole('button', { name: 'Find a channel' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByRole('textbox', { name: 'Find a channel' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Find a channel' }));
    fireEvent.blur(screen.getByRole('textbox', { name: 'Find a channel' }));
    expect(screen.queryByRole('textbox', { name: 'Find a channel' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Find a channel' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Find a channel' }), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('textbox', { name: 'Find a channel' })).toBeNull();
  });

  it('narrows the guide to the channels chosen from its filter', async () => {
    const onShow = vi.fn();

    render(<Tools onShow={onShow} />);

    await userEvent.click(screen.getByRole('button', { name: 'Which channels' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Sport' }));

    expect(onShow).toHaveBeenCalledWith('Sport');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(GuideTools.displayName).toBe('GuideTools');
  });
});
