import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectGroup } from '@ValenceLabs/core/components/SelectGroup/SelectGroup';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';

describe('SelectGroup', () => {
  it('gathers options under a label', async () => {
    render(
      <Select aria-label="Audio">
        <SelectGroup label="English">
          <SelectItem value="en-51">5.1</SelectItem>
        </SelectGroup>
      </Select>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Audio' }));
    expect(await screen.findByRole('group', { name: 'English' })).toContainElement(
      screen.getByRole('option', { name: '5.1' }),
    );
  });
});
