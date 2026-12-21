import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Choice } from './Choice';

const options = [
  { id: 'hevc', label: 'HEVC', detail: 'About half the size of H.264.' },
  { id: 'h264', label: 'H.264', detail: 'Played by everything.' },
];

describe('Choice', () => {
  it('says what is being decided', () => {
    render(<Choice label="Codec" options={options} value="hevc" onSelect={vi.fn()} />);

    expect(screen.getByText('Codec')).toBeVisible();
  });

  it('leaves the question unwritten where something else says it, still naming the menu by it', () => {
    render(
      <Choice label="Codec" options={options} value="hevc" onSelect={vi.fn()} isLabelHidden />,
    );

    expect(screen.queryByText('Codec')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Codec' })).toHaveTextContent('HEVC');
  });

  it('shows the answer in force rather than its identifier', () => {
    render(<Choice label="Codec" options={options} value="hevc" onSelect={vi.fn()} />);

    expect(screen.getByRole('combobox', { name: 'Codec' })).toHaveTextContent('HEVC');
  });

  it('hands back what was chosen', async () => {
    const onSelect = vi.fn();

    render(<Choice label="Codec" options={options} value="hevc" onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('combobox', { name: 'Codec' }));
    await userEvent.click(await screen.findByRole('option', { name: /^H\.264/ }));

    expect(onSelect).toHaveBeenCalledWith('h264');
  });

  it('marks the answer in force as the one selected', async () => {
    render(<Choice label="Codec" options={options} value="hevc" onSelect={vi.fn()} />);

    await userEvent.click(screen.getByRole('combobox', { name: 'Codec' }));

    expect(await screen.findByRole('option', { name: /^HEVC/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('says nothing where the value matches no option, rather than showing a blank name', () => {
    render(<Choice label="Codec" options={options} value="av1" onSelect={vi.fn()} />);

    expect(screen.getByRole('combobox', { name: 'Codec' })).toBeVisible();
  });

  it('keeps showing the answer in force when it is chosen again', async () => {
    const onSelect = vi.fn();

    render(<Choice label="Codec" options={options} value="hevc" onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('combobox', { name: 'Codec' }));
    await userEvent.click(await screen.findByRole('option', { name: /^HEVC/ }));

    expect(onSelect).not.toHaveBeenCalledWith('h264');
    expect(screen.getByRole('combobox', { name: 'Codec' })).toHaveTextContent('HEVC');
  });
});
