import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Home as HomeIcon } from '@keyline-icons/react';
import { SidebarGroup } from './SidebarGroup';

const ITEMS = [
  { id: 'sessions', label: 'Sessions', icon: HomeIcon },
  { id: 'links', label: 'Links', icon: HomeIcon },
];

const group = (extra: Partial<Parameters<typeof SidebarGroup>[0]> = {}) => (
  <SidebarGroup
    label="Activity"
    items={ITEMS}
    value="sessions"
    onSelect={vi.fn()}
    markGroup="mark"
    pointedAt={null}
    onPointAt={vi.fn()}
    {...extra}
  />
);

describe('SidebarGroup', () => {
  it('draws a destructive row in the colour of danger, and the rest as usual', () => {
    render(
      group({
        isFoldable: false,
        items: [...ITEMS, { id: 'leave', label: 'Sign out', icon: HomeIcon, isDestructive: true }],
      }),
    );

    expect(screen.getByRole('button', { name: 'Sign out' })).toHaveClass('text-danger');
    expect(screen.getByRole('button', { name: 'Links' })).not.toHaveClass('text-danger');
  });

  it('shows every destination with its icon, whether or not it is current', () => {
    const { container } = render(group());

    expect(screen.getByRole('button', { name: 'Links' })).toBeInTheDocument();
    expect(container.querySelectorAll('li svg')).toHaveLength(ITEMS.length);
  });

  it('draws the mark of the service a destination is for in place of its icon', () => {
    const { container } = render(
      group({ items: [{ id: 'discord', label: 'Discord', icon: HomeIcon, brand: 'discord' }] }),
    );

    expect(container.querySelector('li svg')).toBeNull();
    expect(container.querySelector('li [style*="mask-image"]')).not.toBeNull();
  });

  it('hangs the destinations of a labelled group from one line', () => {
    const { container } = render(group());

    expect(container.querySelector('ul')?.className).toContain('before:w-px');
  });

  it('marks the current destination on the line, and no other', () => {
    render(group());

    expect(screen.getByRole('button', { name: 'Sessions' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: 'Links' })).not.toHaveAttribute('aria-current');
  });

  it('folds and unfolds by its label, and says which it is', async () => {
    const user = userEvent.setup();

    render(group());

    const fold = screen.getByRole('button', { name: 'Activity' });

    expect(fold).toHaveAttribute('aria-expanded', 'true');

    await user.click(fold);

    expect(fold).toHaveAttribute('aria-expanded', 'false');
  });

  it('is held open or folded by its caller, and tells the caller when it is pressed', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(group({ isOpen: false, onOpenChange }));

    const fold = screen.getByRole('button', { name: 'Activity' });

    expect(fold).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Links' })).not.toBeInTheDocument();

    await user.click(fold);

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('shows its label as a plain heading over its destinations where it does not fold', () => {
    const { container } = render(group({ isFoldable: false }));

    expect(screen.getByText('Activity').tagName).toBe('P');
    expect(screen.queryByRole('button', { name: 'Activity' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Links' })).toBeInTheDocument();
    expect(container.querySelector('ul')?.className).not.toContain('before:w-px');
  });

  it('cannot be folded where it has no label', () => {
    render(
      <SidebarGroup
        items={ITEMS}
        value="sessions"
        onSelect={vi.fn()}
        markGroup="mark"
        pointedAt={null}
        onPointAt={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { expanded: true })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sessions' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SidebarGroup.displayName).toBe('SidebarGroup');
  });

  it('makes a destination with an address a link, which a plain click still opens here', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      group({
        items: ITEMS.map((item) => ({ ...item, href: `/admin/${item.id}` })),
        onSelect,
      }),
    );

    const links = screen.getByRole('link', { name: 'Links' });

    expect(links).toHaveAttribute('href', '/admin/links');
    expect(screen.getByRole('link', { name: 'Sessions' })).toHaveAttribute('aria-current', 'page');

    await user.click(links);

    expect(onSelect).toHaveBeenCalledWith('links');
  });

  it('keeps a destination a button while the sidebar is folded, so it can say what it is', () => {
    render(
      group({
        items: ITEMS.map((item) => ({ ...item, href: `/admin/${item.id}` })),
        isCollapsed: true,
      }),
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows a spinner beside a destination with work under way, but not while folded', () => {
    const busy = ITEMS.map((item) => (item.id === 'links' ? { ...item, isBusy: true } : item));
    const { rerender } = render(group({ items: busy }));

    expect(screen.getAllByRole('status')).toHaveLength(1);

    rerender(group({ items: busy, isCollapsed: true }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
