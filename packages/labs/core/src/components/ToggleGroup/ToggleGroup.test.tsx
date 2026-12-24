import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from './ToggleGroup';

describe('ToggleGroup', () => {
  it('presses one of its toggles at a time', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup label="View" defaultValue="grid" onValueChange={onValueChange}>
        <Toggle value="grid">Grid</Toggle>
        <Toggle value="list">List</Toggle>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group', { name: 'View' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(onValueChange).toHaveBeenCalledWith('list');
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('takes the card tone for a row that sits in a menu', () => {
    render(
      <ToggleGroup label="Theme" tone="card" defaultValue="system">
        <Toggle value="system">System</Toggle>
        <Toggle value="dark">Dark</Toggle>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group', { name: 'Theme' })).toHaveAttribute('data-tone', 'card');
  });

  it('rounds fully as a pill', () => {
    render(
      <ToggleGroup label="Order" shape="pill" defaultValue="new">
        <Toggle value="new">New</Toggle>
        <Toggle value="old">Old</Toggle>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group', { name: 'Order' })).toHaveAttribute('data-shape', 'pill');
  });

  it('presses several when it allows', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup label="Show" multiple defaultValue={['films']} onValueChange={onValueChange}>
        <Toggle value="films">Films</Toggle>
        <Toggle value="shows">Shows</Toggle>
      </ToggleGroup>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Shows' }));
    expect(onValueChange).toHaveBeenCalledWith(['films', 'shows']);
  });
});
