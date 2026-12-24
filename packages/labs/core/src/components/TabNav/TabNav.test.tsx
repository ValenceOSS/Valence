import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Film, House } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import type { TabNavItem } from '@ValenceLabs/core/components/Tabs/Tabs.types';
import { TabNav } from './TabNav';

const items = [
  { value: 'home', label: 'Home', href: '/', icon: House, activeIcon: Film },
  { value: 'films', label: 'Films', href: '/films', badge: 3 },
];

const withMenus = (onLibrary = vi.fn(), onSort = vi.fn()): TabNavItem[] => [
  ...items,
  {
    value: 'library',
    label: 'Library',
    href: '/library',
    menu: {
      label: 'Libraries',
      value: 'films',
      onValueChange: onLibrary,
      items: [
        { value: 'films', label: 'All films', href: '/library/films' },
        { value: 'shows', label: 'All shows', href: '/library/shows', badge: 'New' },
      ],
    },
  },
  {
    value: 'sort',
    label: 'Sort',
    href: '/sort',
    choices: {
      label: 'Sort by',
      value: 'title',
      onValueChange: onSort,
      options: [
        { value: 'title', label: 'Title' },
        { value: 'year', label: 'Year', group: 'Release' },
        { value: 'added', label: 'Added', group: 'Release' },
      ],
    },
  },
];

describe('TabNav', () => {
  it('links to each place and marks where you are', () => {
    render(<TabNav label="Main" items={items} value="films" onNavigate={() => undefined} />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Films/u })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
  });

  it('rounds fully when asked for a pill', () => {
    render(<TabNav label="Main" items={items} value="films" shape="pill" />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveAttribute('data-shape', 'pill');
  });

  it('says where it went when a place is chosen', async () => {
    const onNavigate = vi.fn();
    render(<TabNav label="Main" items={items} value="home" look="bar" onNavigate={onNavigate} />);
    await userEvent.click(screen.getByRole('link', { name: /Films/u }));
    expect(onNavigate).toHaveBeenCalledWith('films');
  });

  it('moves its mark with the pointer and keyboard, and back once they leave', () => {
    render(<TabNav label="Main" items={items} value="home" />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const films = screen.getByRole('link', { name: /Films/u });
    fireEvent.pointerEnter(films);
    fireEvent.pointerLeave(nav);
    fireEvent.focus(films);
    fireEvent.blur(films, { relatedTarget: screen.getByRole('link', { name: 'Home' }) });
    fireEvent.blur(films, { relatedTarget: document.body });
    expect(films).not.toHaveAttribute('aria-current');
  });

  it('opens a place menu of pages and says which was chosen', async () => {
    const onNavigate = vi.fn();
    const onLibrary = vi.fn();
    render(
      <TabNav
        label="Main"
        items={withMenus(onLibrary)}
        value="library"
        defaultMenu="library"
        onNavigate={onNavigate}
      />,
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: /All shows/u }));
    expect(onLibrary).toHaveBeenCalledWith('shows');
    expect(onNavigate).toHaveBeenCalledWith('library');
  });

  it('opens a menu of choices in groups and says which was picked', async () => {
    const onNavigate = vi.fn();
    const onSort = vi.fn();
    render(
      <TabNav
        label="Main"
        items={withMenus(vi.fn(), onSort)}
        value="home"
        look="bar"
        onNavigate={onNavigate}
      />,
    );
    const sort = screen.getByRole('button', { name: /Sort/u });
    fireEvent.focus(sort);
    await userEvent.click(sort);
    expect(onNavigate).toHaveBeenCalledWith('sort');
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Year' }));
    expect(onSort).toHaveBeenCalledWith('year');
  });

  it('shows each choice with its face, setting nested choices in under the one they belong to', async () => {
    render(
      <TabNav
        label="Main"
        value="films"
        items={[
          {
            value: 'films',
            label: 'Films',
            href: '/films',
            choices: {
              label: 'Film library',
              value: 'all',
              onValueChange: vi.fn(),
              options: [
                { value: 'all', label: 'All films' },
                {
                  value: 'here',
                  label: 'Kept here',
                  face: <span data-testid="face" />,
                  nested: true,
                },
              ],
            },
          },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Films/u }));
    const kept = await screen.findByRole('menuitemradio', { name: 'Kept here' });
    expect(kept).toContainElement(screen.getByTestId('face'));
    expect(screen.getByTestId('face').parentElement).toHaveClass('ps-4');
  });
});
