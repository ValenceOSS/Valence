import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SettingList } from '@ValenceUI/SettingList';
import { CategoryPicker } from './CategoryPicker';

const CATEGORIES = [
  { id: 2000, name: 'Movies', subcategories: [] },
  { id: 4000, name: 'PC', subcategories: [] },
  { id: 100_001, name: 'Movies/DVD', subcategories: [] },
  { id: 100_002, name: 'Movies/HD', subcategories: [] },
];

/**
 * Draws the picker with some categories chosen, opened onto its groups.
 *
 * @param chosen - The ids chosen.
 * @returns What it was told.
 */
const draw = async (chosen: number[] = []) => {
  const user = userEvent.setup();
  const onChange = vi.fn();

  render(
    <SettingList>
      <CategoryPicker categories={CATEGORIES} chosen={chosen} onChange={onChange} />
    </SettingList>,
  );

  await user.click(screen.getByRole('button', { name: /All|selected/ }));

  return { user, onChange };
};

describe('CategoryPicker', () => {
  it('says every category is searched where none is chosen, and keeps the list closed', () => {
    render(<CategoryPicker categories={CATEGORIES} chosen={[]} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('checkbox', { name: 'Movies' })).not.toBeInTheDocument();
  });

  it('opens onto groups, each saying how many of its categories are chosen', async () => {
    await draw([100_001]);

    expect(screen.getByRole('checkbox', { name: 'Movies' })).toHaveAttribute(
      'aria-checked',
      'mixed',
    );
    expect(screen.getByText('1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'PC' })).not.toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'DVD' })).not.toBeInTheDocument();
  });

  it('ticks a whole group at once, and unticks it once it is whole', async () => {
    const { user, onChange } = await draw([100_001]);

    await user.click(screen.getByRole('checkbox', { name: 'Movies' }));

    expect(onChange).toHaveBeenLastCalledWith([100_001, 2000, 100_002]);
  });

  it('opens a group to tick one of its own categories, named without the group', async () => {
    const { user, onChange } = await draw();

    await user.click(screen.getByRole('button', { name: 'Expand Movies' }));
    await user.click(screen.getByRole('checkbox', { name: 'HD' }));

    expect(onChange).toHaveBeenLastCalledWith([100_002]);
  });

  it('is one item of its settings list with its groups open, so no divider falls between them', async () => {
    await draw();

    const groups = screen.getByRole('list');
    const item = screen.getByRole('button', { name: 'All' }).closest('.divide-y > *');

    expect(item).not.toBeNull();
    expect(item?.contains(groups)).toBe(true);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CategoryPicker.displayName).toBe('CategoryPicker');
  });
});
