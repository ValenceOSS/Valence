import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Film } from '@keyline-icons/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SidebarItem } from './SidebarItem';

const refs = { washRef: createRef<HTMLSpanElement>(), tickRef: createRef<HTMLSpanElement>() };

describe('SidebarItem', () => {
  it('goes to its place when pressed', async () => {
    const onNavigate = vi.fn();
    render(
      <SidebarItem
        value="films"
        label="Films"
        icon={Film}
        current={false}
        lit={false}
        rail={false}
        {...refs}
        onNavigate={onNavigate}
        onPoint={() => undefined}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Films/u }));
    expect(onNavigate).toHaveBeenCalledWith('films');
  });

  it('is a link when it has an address', () => {
    render(
      <SidebarItem
        value="films"
        label="Films"
        href="/films"
        icon={Film}
        current
        lit
        rail={false}
        {...refs}
        onNavigate={() => undefined}
        onPoint={() => undefined}
      />,
    );
    expect(screen.getByRole('link', { name: /Films/u })).toHaveAttribute('aria-current', 'page');
  });
});
