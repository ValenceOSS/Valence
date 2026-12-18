import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';

describe('Select', () => {
  it('chooses one of its items', async () => {
    const onValueChange = vi.fn();
    render(
      <Select aria-label="Quality" defaultValue="auto" onValueChange={onValueChange}>
        <SelectItem value="auto">Automatic</SelectItem>
        <SelectItem value="4k">4K</SelectItem>
      </Select>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Quality' }));
    await userEvent.click(await screen.findByRole('option', { name: '4K' }));
    expect(onValueChange).toHaveBeenCalledWith('4k', expect.anything());
  });

  it('shows its placeholder before a choice', () => {
    render(
      <Select aria-label="Quality" placeholder="Pick a quality">
        <SelectItem value="auto">Automatic</SelectItem>
      </Select>,
    );
    expect(screen.getByText('Pick a quality')).toBeInTheDocument();
  });
});
