import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Combobox } from './Combobox';

const options = [
  { value: 'drama', label: 'Drama' },
  { value: 'crime', label: 'Crime' },
  { value: 'comedy', label: 'Comedy' },
];

describe('Combobox', () => {
  it('narrows its options as you type and takes one', async () => {
    const onValueChange = vi.fn();
    render(<Combobox aria-label="Genre" options={options} onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('combobox', { name: 'Genre' }), 'cr');
    const crime = await screen.findByRole('option', { name: 'Crime' });
    expect(screen.queryByRole('option', { name: 'Drama' })).not.toBeInTheDocument();
    await userEvent.click(crime);
    expect(onValueChange).toHaveBeenCalledWith('crime');
  });

  it('holds several as chips that can be removed', async () => {
    const onValueChange = vi.fn();
    render(
      <Combobox
        multiple
        aria-label="Genres"
        options={options}
        defaultValue={['drama', 'crime']}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove Drama' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['crime']);
  });
});
