import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';

describe('SelectItem', () => {
  it('is an option, with its detail beside it', async () => {
    render(
      <Select aria-label="Quality" showDetail>
        <SelectItem value="4k" detail="Needs 25 Mbps">
          4K
        </SelectItem>
      </Select>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Quality' }));
    expect(await screen.findByRole('option', { name: /4K/u })).toBeInTheDocument();
    expect(screen.getByText('Needs 25 Mbps')).toBeInTheDocument();
  });
});
