import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Film, Tag } from '@keyline-icons/react';
import { describe, expect, it, vi } from 'vitest';
import { InputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroup';
import { Combobox } from './Combobox';

const options = [
  { value: 'drama', label: 'Drama' },
  { value: 'crime', label: 'Crime' },
  { value: 'comedy', label: 'Comedy' },
];

const rich = [
  { value: 'drama', label: 'Drama', icon: Film, detail: '120 films' },
  { value: 'crime', label: 'Crime', disabled: true },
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
  it('offers to add what was typed when nothing matches it', async () => {
    const onValueChange = vi.fn();
    render(
      <Combobox
        aria-label="Genre"
        options={options}
        creatable
        addText={(q) => `Make ${q}`}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.type(screen.getByRole('combobox', { name: 'Genre' }), 'Noir');
    await userEvent.click(await screen.findByRole('option', { name: 'Make Noir' }));
    expect(onValueChange).toHaveBeenCalledWith('Noir');
    expect(screen.getByRole('combobox', { name: 'Genre' })).toHaveValue('Noir');
  });

  it('says when nothing matches, and clears what it holds', async () => {
    const onValueChange = vi.fn();
    render(
      <Combobox
        aria-label="Genre"
        options={rich}
        defaultValue="drama"
        emptyText="Nothing like that"
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Genre' })).toHaveValue('Drama');
    await userEvent.click(screen.getByRole('button', { name: 'Show options' }));
    expect(await screen.findByText('120 films')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await userEvent.type(screen.getByRole('combobox', { name: 'Genre' }), 'zzz');
    expect(await screen.findByText('Nothing like that')).toBeInTheDocument();
  });

  it('keeps values it does not know as they are, and takes its look from a group', () => {
    render(
      <InputGroup size="sm" shape="pill">
        <Combobox aria-label="Genre" options={options} value="western" icon={Tag} shadow readOnly />
      </InputGroup>,
    );
    expect(screen.getByRole('combobox', { name: 'Genre' })).toHaveValue('western');
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
  });

  it('adds typed values as chips and follows the ones it is given', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Combobox
        multiple
        aria-label="Genres"
        options={options}
        creatable
        icon={Tag}
        placeholder="Add genres"
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByPlaceholderText('Add genres')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('combobox', { name: 'Genres' }), 'Noir');
    await userEvent.click(await screen.findByRole('option', { name: 'Add “Noir”' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['Noir']);
    await userEvent.keyboard('{Escape}');
    rerender(<Combobox multiple aria-label="Genres" options={options} value={['crime', 'Noir']} />);
    expect(screen.getByRole('button', { name: 'Remove Noir' })).toBeInTheDocument();
  });
});
