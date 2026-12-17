import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Breadcrumbs } from './Breadcrumbs';

const crumbs = ['Home', 'Films', 'Drama', '1990s', 'Heat'].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

describe('Breadcrumbs', () => {
  it('marks where you are', () => {
    render(<Breadcrumbs label="Folder" crumbs={crumbs.slice(0, 3)} />);
    expect(screen.getByRole('navigation', { name: 'Folder' })).toBeInTheDocument();
    expect(screen.getByText('Drama').closest('[aria-current]')).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('goes back up the trail', async () => {
    const onNavigate = vi.fn();
    render(<Breadcrumbs label="Folder" crumbs={crumbs.slice(0, 3)} onNavigate={onNavigate} />);
    await userEvent.click(screen.getByRole('button', { name: 'Films' }));
    expect(onNavigate).toHaveBeenCalledWith('films');
  });

  it('folds the middle of a long trail into a menu', async () => {
    const onNavigate = vi.fn();
    render(
      <Breadcrumbs
        label="Folder"
        crumbs={crumbs}
        most={4}
        moreLabel="More folders"
        onNavigate={onNavigate}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Films' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More folders' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Films' }));
    expect(onNavigate).toHaveBeenCalledWith('films');
  });

  it('draws a crumb with an address as a link', () => {
    render(
      <Breadcrumbs
        label="Folder"
        crumbs={[
          { value: 'home', label: 'Home', href: '/home' },
          { value: 'here', label: 'Here' },
        ]}
      />,
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home');
  });
});
