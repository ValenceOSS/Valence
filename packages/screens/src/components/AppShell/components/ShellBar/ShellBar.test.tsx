import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Home, Tv } from '@keyline-icons/react/fill';
import { describe, expect, it, vi } from 'vitest';
import { ShellBar } from './ShellBar';

const PLACES = [
  { value: 'home', label: 'Home', href: '#home', icon: Home },
  { value: 'shows', label: 'Shows', href: '#shows', icon: Tv },
];

const draw = (onSelect = vi.fn()) => {
  render(
    <ShellBar
      brand={<span>Valence</span>}
      places={PLACES}
      section="home"
      onSelect={onSelect}
      tools={<span>Tools</span>}
      solidity={0}
    />,
  );

  return onSelect;
};

describe('ShellBar', () => {
  it('holds the mark, the places and the tools', () => {
    draw();

    expect(screen.getByText('Valence')).toBeInTheDocument();
    expect(screen.getByText('Tools')).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('link', {
        name: 'Home',
      }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('goes to a place from the capsule', async () => {
    const onSelect = draw();

    await userEvent.click(screen.getByRole('link', { name: 'Shows' }));

    expect(onSelect).toHaveBeenCalledWith('shows');
  });

  it('offers the places as a menu too, for a window too narrow for the capsule', async () => {
    const onSelect = draw();

    await userEvent.click(screen.getByRole('button', { name: 'Places' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Shows' }));

    expect(onSelect).toHaveBeenCalledWith('shows');
  });

  it('starts clear and fills in as it is told', () => {
    const { container } = render(
      <ShellBar
        brand={null}
        places={[]}
        section="home"
        onSelect={vi.fn()}
        tools={null}
        solidity={0.4}
      />,
    );

    expect(container.querySelector('[data-slot="nav-bar-fill"]')).toHaveStyle({ opacity: '0.4' });
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ShellBar.displayName).toBe('ShellBar');
  });
});
