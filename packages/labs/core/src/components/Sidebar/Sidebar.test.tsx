import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Film, Tv } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

const groups = [
  {
    id: 'library',
    label: 'Library',
    foldable: true,
    items: [
      { value: 'films', label: 'Films', icon: Film },
      { value: 'shows', label: 'Shows', icon: Tv, count: 3 },
    ],
  },
];

describe('Sidebar', () => {
  it('marks where you are and goes elsewhere', async () => {
    const onNavigate = vi.fn();
    render(<Sidebar label="Main" groups={groups} value="films" onNavigate={onNavigate} />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Films/u })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: /Shows/u }));
    expect(onNavigate).toHaveBeenCalledWith('shows');
  });

  it('tucks into a rail', async () => {
    const onStateChange = vi.fn();
    render(
      <Sidebar
        label="Main"
        groups={groups}
        value="films"
        onNavigate={() => undefined}
        state="open"
        onStateChange={onStateChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Close the sidebar' }));
    expect(onStateChange).toHaveBeenCalledWith('rail');
  });
});
